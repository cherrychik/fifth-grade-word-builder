import type { Grade } from "./grades";
import type { SentenceItem } from "./sentence-builder";

type Frame = { frame: string; items: [string, string][] };

// Fixed starter sets per grade (not a growing collection): 30 sentences each,
// ten frames of three. Each grade has sentence frames at its level: short be/like/can frames in grade 3, up to
// plans, advice and comparison in grade 6.
const FRAMES: Record<Grade, Frame[]> = {
  3: [
    { frame: "I am ~.", items: [["I am Mina.", "나는 미나야."], ["I am happy.", "나는 행복해."], ["I am ten years old.", "나는 열 살이야."]] },
    { frame: "It is ~.", items: [["It is a dog.", "그것은 개야."], ["It is big.", "그것은 커."], ["It is red.", "그것은 빨간색이야."]] },
    { frame: "I like ~.", items: [["I like apples.", "나는 사과를 좋아해."], ["I like blue.", "나는 파란색을 좋아해."], ["I like dogs.", "나는 개를 좋아해."]] },
    { frame: "I can ~.", items: [["I can swim.", "나는 수영할 수 있어."], ["I can jump.", "나는 점프할 수 있어."], ["I can sing.", "나는 노래할 수 있어."]] },
    { frame: "I have ~.", items: [["I have a pencil.", "나는 연필을 가지고 있어."], ["I have two books.", "나는 책 두 권을 가지고 있어."], ["I have a ball.", "나는 공을 가지고 있어."]] },
    { frame: "I don't like ~.", items: [["I don't like carrots.", "나는 당근을 좋아하지 않아."], ["I don't like snakes.", "나는 뱀을 좋아하지 않아."], ["I don't like rain.", "나는 비를 좋아하지 않아."]] },
    { frame: "Is it ~?", items: [["Is it a cat?", "그것은 고양이니?"], ["Is it your bag?", "그것은 네 가방이니?"], ["Is it cold?", "날씨가 춥니?"]] },
    { frame: "Look at ~.", items: [["Look at the bird.", "저 새를 봐."], ["Look at the sky.", "하늘을 봐."], ["Look at my robot.", "내 로봇을 봐."]] },
    { frame: "How many ~?", items: [["How many apples?", "사과가 몇 개니?"], ["How many dogs?", "개가 몇 마리니?"], ["How many pencils?", "연필이 몇 자루니?"]] },
    { frame: "Can you ~?", items: [["Can you swim?", "너는 수영할 수 있니?"], ["Can you dance?", "너는 춤출 수 있니?"], ["Can you skate?", "너는 스케이트를 탈 수 있니?"]] },
  ],
  4: [
    { frame: "This is my ~.", items: [["This is my sister.", "이 사람은 내 여동생이야."], ["This is my bag.", "이것은 내 가방이야."], ["This is my teacher.", "이분은 우리 선생님이야."]] },
    { frame: "Do you like ~?", items: [["Do you like pizza?", "너는 피자를 좋아하니?"], ["Do you like music?", "너는 음악을 좋아하니?"], ["Do you like soccer?", "너는 축구를 좋아하니?"]] },
    { frame: "It is on / in / under ~.", items: [["It is on the desk.", "그것은 책상 위에 있어."], ["It is under the chair.", "그것은 의자 아래에 있어."], ["It is in the box.", "그것은 상자 안에 있어."]] },
    { frame: "Let's ~.", items: [["Let's play soccer.", "축구 하자."], ["Let's go to the park.", "공원에 가자."], ["Let's sing together.", "같이 노래하자."]] },
    { frame: "I am ~ing.", items: [["I am reading a book.", "나는 책을 읽고 있어."], ["I am making a robot.", "나는 로봇을 만들고 있어."], ["I am drawing a picture.", "나는 그림을 그리고 있어."]] },
    { frame: "What time is it? / It is ~.", items: [["What time is it?", "지금 몇 시니?"], ["It is seven o'clock.", "7시야."], ["It is time for lunch.", "점심 먹을 시간이야."]] },
    { frame: "How much is ~?", items: [["How much is it?", "그것은 얼마니?"], ["How much is this cap?", "이 모자는 얼마니?"], ["How much is that umbrella?", "저 우산은 얼마니?"]] },
    { frame: "Is this your ~?", items: [["Is this your pencil?", "이것은 네 연필이니?"], ["Is this your umbrella?", "이것은 네 우산이니?"], ["Is this your cap?", "이것은 네 모자니?"]] },
    { frame: "Don't ~.", items: [["Don't run here.", "여기서 뛰지 마."], ["Don't touch it.", "그것을 만지지 마."], ["Don't be late.", "늦지 마."]] },
    { frame: "I want ~.", items: [["I want some water.", "나는 물을 좀 원해."], ["I want a new bike.", "나는 새 자전거를 원해."], ["I want some milk.", "나는 우유를 좀 원해."]] },
  ],
  5: [
    { frame: "Where are you from? / I am from ~.", items: [["Where are you from?", "너는 어디에서 왔니?"], ["I am from Korea.", "나는 한국에서 왔어."], ["She is from Canada.", "그녀는 캐나다에서 왔어."]] },
    { frame: "My favorite ~ is ~.", items: [["My favorite subject is science.", "내가 가장 좋아하는 과목은 과학이야."], ["My favorite season is winter.", "내가 가장 좋아하는 계절은 겨울이야."], ["My favorite sport is baseball.", "내가 가장 좋아하는 운동은 야구야."]] },
    { frame: "I want to ~.", items: [["I want to be a cook.", "나는 요리사가 되고 싶어."], ["I want to visit Jeju.", "나는 제주를 방문하고 싶어."], ["I want to ride a bike.", "나는 자전거를 타고 싶어."]] },
    { frame: "I ~ed … (지난 일)", items: [["I went to the park yesterday.", "나는 어제 공원에 갔어."], ["I played soccer with my friends.", "나는 친구들과 축구를 했어."], ["I visited my uncle last weekend.", "나는 지난 주말에 삼촌을 방문했어."]] },
    { frame: "May I ~?", items: [["May I take a picture?", "사진을 찍어도 될까요?"], ["May I sit here?", "여기에 앉아도 될까요?"], ["May I use your pen?", "네 펜을 써도 될까?"]] },
    { frame: "I ~ at ~. (하루 일과)", items: [["I get up at seven.", "나는 7시에 일어나."], ["I go to school at eight.", "나는 8시에 학교에 가."], ["I go to bed at ten.", "나는 10시에 잠자리에 들어."]] },
    { frame: "Whose ~ is this?", items: [["Whose bag is this?", "이것은 누구의 가방이니?"], ["Whose pencil is this?", "이것은 누구의 연필이니?"], ["It is Mina's bag.", "그것은 미나의 가방이야."]] },
    { frame: "There is / are ~.", items: [["There is a book on the desk.", "책상 위에 책이 한 권 있어."], ["There is a cat under the tree.", "나무 아래에 고양이가 한 마리 있어."], ["There are two cups on the table.", "탁자 위에 컵이 두 개 있어."]] },
    { frame: "Where is ~? (길 찾기)", items: [["Where is the library?", "도서관은 어디에 있니?"], ["Go straight and turn left.", "곧장 가서 왼쪽으로 돌아."], ["It is next to the bank.", "그것은 은행 옆에 있어."]] },
    { frame: "I will ~.", items: [["What will you do this summer?", "너는 이번 여름에 무엇을 할 거니?"], ["I will go camping.", "나는 캠핑을 갈 거야."], ["I will visit my grandma.", "나는 할머니를 방문할 거야."]] },
  ],
  6: [
    { frame: "I am in the ~ grade.", items: [["What grade are you in?", "너는 몇 학년이니?"], ["I am in the sixth grade.", "나는 6학년이야."], ["My brother is in the third grade.", "내 남동생은 3학년이야."]] },
    { frame: "I am going to ~.", items: [["I am going to visit my grandparents.", "나는 조부모님을 방문할 거야."], ["I am going to learn the guitar.", "나는 기타를 배울 거야."], ["I am going to join the art club.", "나는 미술 동아리에 들어갈 거야."]] },
    { frame: "You should ~.", items: [["You should wear a helmet.", "너는 헬멧을 써야 해."], ["We should save the earth.", "우리는 지구를 지켜야 해."], ["You should go to bed early.", "너는 일찍 자야 해."]] },
    { frame: "I am ~er than ~.", items: [["I am taller than my brother.", "나는 내 남동생보다 키가 더 커."], ["This bag is bigger than that one.", "이 가방은 저것보다 더 커."], ["My dog is faster than your dog.", "내 개는 네 개보다 더 빨라."]] },
    { frame: "How often do you ~?", items: [["How often do you exercise?", "너는 얼마나 자주 운동하니?"], ["How often do you read books?", "너는 얼마나 자주 책을 읽니?"], ["I exercise three times a week.", "나는 일주일에 세 번 운동해."]] },
    { frame: "I have a ~. (아플 때)", items: [["I have a headache.", "나는 머리가 아파."], ["I have a cold.", "나는 감기에 걸렸어."], ["I have a stomachache.", "나는 배가 아파."]] },
    { frame: "Why ~? / Because ~.", items: [["Why are you so happy?", "너는 왜 그렇게 행복하니?"], ["Because I won the game.", "왜냐하면 내가 경기에서 이겼기 때문이야."], ["Because today is my birthday.", "왜냐하면 오늘이 내 생일이기 때문이야."]] },
    { frame: "How can I get to ~?", items: [["How can I get to the museum?", "박물관에 어떻게 갈 수 있나요?"], ["Take bus number seven.", "7번 버스를 타세요."], ["It is across from the hospital.", "그것은 병원 맞은편에 있어요."]] },
    { frame: "I would like ~.", items: [["What would you like to eat?", "무엇을 드시겠어요?"], ["I would like a sandwich.", "저는 샌드위치를 먹고 싶어요."], ["I would like some orange juice.", "저는 오렌지 주스를 좀 마시고 싶어요."]] },
    { frame: "When is ~?", items: [["When is your birthday?", "네 생일은 언제니?"], ["It is on May fifth.", "5월 5일이야."], ["My birthday is in December.", "내 생일은 12월이야."]] },
  ],
};

export function generalSentences(grade: Grade): SentenceItem[] {
  return FRAMES[grade].flatMap(({ frame, items }) =>
    items.map(([english, korean]) => ({ english, korean, frame })),
  );
}
