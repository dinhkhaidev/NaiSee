-- ============================================================================
-- CHẠM PHỐ — SMART CITY INCIDENT REPORTING PLATFORM
-- DATABASE SCHEMA, POSTGIS SPATIAL INDEXING, RLS & AUDIT ENGINE
-- Ward: Phường Trấn Biên, TP. Biên Hòa, Tỉnh Đồng Nai
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 1. PROFILES & ROLES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('citizen', 'volunteer', 'officer', 'admin')),
  neighborhood TEXT NOT NULL DEFAULT 'Khu phố 1',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. INCIDENTS TABLE (The Shared Case Record)
CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL, -- Format: CP-2026-XXXX
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('waste', 'streetlight', 'flooding', 'road')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'verifying', 'in_progress', 'resolved', 'reopened')),
  stage TEXT NOT NULL DEFAULT 'unassigned' CHECK (
    stage IN (
      'unassigned',
      'verification_requested',
      'volunteer_assigned',
      'verification_submitted',
      'department_assigned',
      'work_accepted',
      'resolution_submitted',
      'resolution_review',
      'completed',
      'reopened'
    )
  ),
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  location GEOGRAPHY(POINT, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)) STORED,
  address TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  image_url TEXT,
  resolved_image_url TEXT,
  created_by_session TEXT,
  created_by_user UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_unit TEXT,
  assigned_volunteer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sla_hours INT NOT NULL DEFAULT 72,
  deadline_at TIMESTAMPTZ,
  confirmations_count INT NOT NULL DEFAULT 1,
  is_duplicate BOOLEAN DEFAULT FALSE,
  duplicate_of_id UUID REFERENCES public.incidents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- PostGIS Spatial Index for 50-meter duplicate detection
CREATE INDEX IF NOT EXISTS idx_incidents_location ON public.incidents USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.incidents (status);
CREATE INDEX IF NOT EXISTS idx_incidents_stage ON public.incidents (stage);
CREATE INDEX IF NOT EXISTS idx_incidents_category ON public.incidents (category);
CREATE INDEX IF NOT EXISTS idx_incidents_neighborhood ON public.incidents (neighborhood);

-- 3. INCIDENT SUPPORTERS (+1 Community Confirmation)
CREATE TABLE IF NOT EXISTS public.incident_supporters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_token TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_supporter_per_incident UNIQUE (incident_id, session_token)
);

-- 4. VERIFICATIONS (Volunteer Field Evidence)
CREATE TABLE IF NOT EXISTS public.verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  volunteer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  result TEXT NOT NULL CHECK (result IN ('confirmed', 'already_fixed', 'invalid')),
  evidence_image_url TEXT NOT NULL,
  notes TEXT,
  verified_lat DOUBLE PRECISION,
  verified_lng DOUBLE PRECISION,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. ASSIGNMENTS TABLE (Field Task & Department Coordination History)
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  assignee_type TEXT NOT NULL CHECK (assignee_type IN ('volunteer', 'department')),
  assignee_id TEXT NOT NULL,
  assignee_name TEXT NOT NULL,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'accepted', 'in_progress', 'completed', 'reassigned')),
  deadline_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 6. AUDIT LOGS (Immutable Activity Trace)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  previous_stage TEXT,
  new_stage TEXT,
  details TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. INCIDENT FEEDBACK (Satisfaction Rating & Reopen Requests)
CREATE TABLE IF NOT EXISTS public.incident_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_token TEXT,
  rating INT CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_reopen_request BOOLEAN DEFAULT FALSE,
  reopen_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_supporters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_feedback ENABLE ROW LEVEL SECURITY;

-- 1. Incidents Public Safe Read
CREATE POLICY "Public safe read on incidents"
  ON public.incidents FOR SELECT
  USING (true);

-- 2. Citizens can create new incidents
CREATE POLICY "Anyone can report an incident"
  ON public.incidents FOR INSERT
  WITH CHECK (true);

-- 3. Only Officers and Admins can update incident core state
CREATE POLICY "Officers can update incidents"
  ON public.incidents FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('officer', 'admin')
    )
  );

-- 4. Supporters can +1
CREATE POLICY "Anyone can support an incident"
  ON public.incident_supporters FOR INSERT
  WITH CHECK (true);

-- 5. Volunteers can read and create verifications
CREATE POLICY "Volunteers can submit verifications"
  ON public.verifications FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('volunteer', 'officer', 'admin')
    )
  );

CREATE POLICY "Anyone can view verifications"
  ON public.verifications FOR SELECT
  USING (true);

-- 6. Audit logs: Officers can view, system writes
CREATE POLICY "Officers can view audit logs"
  ON public.audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('officer', 'admin')
    )
  );
