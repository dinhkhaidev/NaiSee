import type { IncidentCategory } from "@/types/incident";

// Hồ sơ và điểm ghim minh họa, không đại diện cho sự cố thực tế.
export const dongNaiDemoCases = [
  ["tam-hiep", 10.9545, 106.8622, "waste", "Rác đọng cạnh điểm thu gom", "Bao rác còn lại sau giờ thu gom, một phần tràn ra lối đi."],
  ["tam-hiep", 10.9489, 106.8635, "streetlight", "Đèn đường chập chờn", "Đèn tắt rồi bật lại nhiều lần vào buổi tối."],
  ["bien-hoa", 10.9592, 106.8149, "road", "Gạch vỉa hè bị bong", "Một số viên gạch bị xô lệch, dễ vấp khi đi bộ."],
  ["long-binh", 10.9569, 106.8980, "flooding", "Nước ứ sau cơn mưa", "Miệng thu nước có lá cây che kín, nước rút chậm."],
  ["trang-dai", 10.9898, 106.8797, "streetlight", "Đèn đường không sáng", "Đoạn đường tối vào buổi tối, cần kiểm tra đèn."],
  ["long-thanh", 10.7908, 106.9547, "road", "Ổ gà sát lề đường", "Mặt đường bong tróc ở đoạn xe máy thường đi qua."],
  ["long-khanh", 10.9383, 107.2426, "waste", "Rác cồng kềnh ở lối đi", "Bàn ghế hỏng để sát lề, lấn phần đường đi bộ."],
  ["dong-xoai", 11.5341, 106.8986, "flooding", "Nước tràn qua lối đi bộ", "Sau mưa, nước đọng tại đoạn thấp cạnh lề."],
  ["loc-ninh", 11.8463, 106.5929, "streetlight", "Đèn đường tắt vào ban đêm", "Một cụm đèn gần lối rẽ cần được kiểm tra."],
] as const satisfies readonly (readonly [string, number, number, IncidentCategory, string, string])[];
