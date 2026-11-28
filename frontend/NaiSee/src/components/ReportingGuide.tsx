import { Camera, Check, MapPin, Send } from 'lucide-react';
import styles from '@/app/home.module.css';

const guideSteps = [
  { title: "Chụp ảnh ổ gà", text: "Bấm Chụp ảnh. Lấy cả ổ gà và một phần đường xung quanh vào ảnh." },
  { title: "Đánh dấu chỗ có ổ gà", text: "Chạm vào nơi có ổ gà trên bản đồ để đặt ghim." },
  { title: "Chọn loại rồi gửi", text: "Chọn Mặt đường và bấm Gửi phản ánh. Giữ mã để tra cứu sau." },
];

function GuideVisual({ step }: { step: number }) {
  return (
    <div className={styles.guideVisual} aria-hidden="true">
      {step === 0 && (
        <div>
          <div className={styles.roadScene}><i /><b /><span>Ổ gà</span></div>
          <div className={styles.mockAction}><Camera size={19} /> Chụp ảnh</div>
        </div>
      )}
      {step === 1 && (
        <div className={styles.pinScreen}>
          <div className={styles.mapSketch}>
            <i /><i /><i /><i /><MapPin size={36} strokeWidth={2.5} /><span>Chỗ có ổ gà</span>
          </div>
          <div className={styles.mockAction}><MapPin size={19} /> Ghim đã đặt</div>
        </div>
      )}
      {step === 2 && (
        <div className={styles.receipt}>
          <div className={styles.mockChoice}><span>Loại sự cố</span><strong>Mặt đường <Check size={16} /></strong></div>
          <div className={styles.mockAction}><Send size={17} /> Gửi phản ánh</div>
          <div className={styles.mockResult}><Check size={17} /><span>Mã phản ánh mẫu <strong>CP-2026-0819</strong></span></div>
        </div>
      )}
    </div>
  );
}

export function ReportingGuide() {
  return (
    <section id="pipeline" className={styles.guide} aria-labelledby="guide-title">
      <h1 id="guide-title">Cách gửi phản ánh trong 3 bước</h1>
      <p className={styles.guideExample}>Bạn gặp ổ gà trên đường? Hãy làm theo ví dụ dưới đây để báo cho phường.</p>
      <ol className={styles.guideSteps} role="list">
        {guideSteps.map((step, index) => (
          <li key={step.title}>
            <div className={styles.guideStepCopy}>
              <span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>
              <div><h2>{step.title}</h2><p>{step.text}</p></div>
            </div>
            <GuideVisual step={index} />
          </li>
        ))}
      </ol>
    </section>
  );
}
