import type { Grade } from "./grades";
import type { SentenceItem } from "./sentence-builder";

type Frame = { frame: string; items: [string, string][] };

// Fixed starter sets per grade (not a growing collection). Each grade has
// sentence frames at its level: short be/like/can frames in grade 3, up to
// plans, advice and comparison in grade 6.
const FRAMES: Record<Grade, Frame[]> = {
  3: [
    { frame: "I am ~.", items: [["I am Mina.", "나는 미나야."], ["I am happy.", "나는 행복해."]] },
    { frame: "It is ~.", items: [["It is a dog.", "그것은 개야."], ["It is big.", "그것은 커."]] },
    { frame: "I like ~.", items: [["I like apples.", "나는 사과를 좋아해."], ["I like blue.", "나는 파란색을 좋아해."]] },
    { frame: "I can ~.", items: [["I can swim.", "나는 수영할 수 있어."], ["I can jump.", "나는 점프할 수 있어."]] },
    { frame: "I have ~.", items: [["I have a pencil.", "나는 연필을 가지고 있어."], ["I have two books.", "나는 책 두 권을 가지고 있어."]] },
  ],
  4: [
    { frame: "This is my ~.", items: [["This is my sister.", "이 사람은 내 여동생이야."], ["This is my bag.", "이것은 내 가방이야."]] },
    { frame: "Do you like ~?", items: [["Do you like pizza?", "너는 피자를 좋아하니?"], ["Do you like music?", "너는 음악을 좋아하니?"]] },
    { frame: "It is on / in / under ~.", items: [["It is on the desk.", "그것은 책상 위에 있어."], ["It is under the chair.", "그것은 의자 아래에 있어."]] },
    { frame: "Let's ~.", items: [["Let's play soccer.", "축구 하자."], ["Let's go to the park.", "공원에 가자."]] },
    { frame: "I am ~ing.", items: [["I am reading a book.", "나는 책을 읽고 있어."], ["I am making a robot.", "나는 로봇을 만들고 있어."]] },
  ],
  5: [
    { frame: "Where are you from? / I am from ~.", items: [["Where are you from?", "너는 어디에서 왔니?"], ["I am from Korea.", "나는 한국에서 왔어."]] },
    { frame: "My favorite ~ is ~.", items: [["My favorite subject is science.", "내가 가장 좋아하는 과목은 과학이야."], ["My favorite season is winter.", "내가 가장 좋아하는 계절은 겨울이야."]] },
    { frame: "I want to ~.", items: [["I want to be a cook.", "나는 요리사가 되고 싶어."], ["I want to visit Jeju.", "나는 제주를 방문하고 싶어."]] },
    { frame: "I ~ed … (지난 일)", items: [["I went to the park yesterday.", "나는 어제 공원에 갔어."], ["I played soccer with my friends.", "나는 친구들과 축구를 했어."]] },
    { frame: "May I ~?", items: [["May I take a picture?", "사진을 찍어도 될까요?"], ["May I sit here?", "여기에 앉아도 될까요?"]] },
  ],
  6: [
    { frame: "I am in the ~ grade.", items: [["What grade are you in?", "너는 몇 학년이니?"], ["I am in the sixth grade.", "나는 6학년이야."]] },
    { frame: "I am going to ~.", items: [["I am going to visit my grandparents.", "나는 조부모님을 방문할 거야."], ["I am going to learn the guitar.", "나는 기타를 배울 거야."]] },
    { frame: "You should ~.", items: [["You should wear a helmet.", "너는 헬멧을 써야 해."], ["We should save the earth.", "우리는 지구를 지켜야 해."]] },
    { frame: "I am ~er than ~.", items: [["I am taller than my brother.", "나는 내 남동생보다 키가 더 커."], ["This bag is bigger than that one.", "이 가방은 저것보다 더 커."]] },
    { frame: "How often do you ~?", items: [["How often do you exercise?", "너는 얼마나 자주 운동하니?"], ["How often do you read books?", "너는 얼마나 자주 책을 읽니?"]] },
  ],
};

export function generalSentences(grade: Grade): SentenceItem[] {
  return FRAMES[grade].flatMap(({ frame, items }) =>
    items.map(([english, korean]) => ({ english, korean, frame })),
  );
}
