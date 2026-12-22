export interface PosePrompt {
  emoji: string;
  title: string;
  tip: string;
}

export interface PoseConcept {
  id: string;
  name: string;
  emoji: string;
  badge: string;
  accentGradient: string;
  poses: PosePrompt[];
}

export const POSE_CONCEPTS: PoseConcept[] = [
  {
    id: 'christmas',
    name: '크리스마스',
    emoji: '🎄',
    badge: 'X-MAS',
    accentGradient: 'from-rose-500 via-red-500 to-emerald-500',
    poses: [
      { emoji: '🎅', title: '산타 모자 포즈', tip: '양손을 머리 위로 모아 뾰족한 산타 모자를 만들어 보세요!' },
      { emoji: '🦌', title: '루돌프 뿔 만들기', tip: '양손을 활짝 펴서 머리 양옆에 루돌프 뿔을 짠!' },
      { emoji: '🎁', title: '내가 오늘의 선물!', tip: '양손으로 턱을 받치고 리본 달린 선물처럼 환하게 웃어요' },
      { emoji: '❄️', title: '첫눈 맞는 표정', tip: '살짝 위를 올려다보며 눈을 기다리는 로맨틱한 눈빛!' },
      { emoji: '🎄', title: '인간 크리스마스 트리', tip: '양팔을 머리 위로 모아 커다란 트리 삼각형을 그려요' },
      { emoji: '🔔', title: '징글벨 종 흔들기', tip: '양손 주먹을 쥐고 귀 옆에서 신나게 딸랑딸랑!' },
      { emoji: '🧣', title: '추워요~ 두 볼 감싸기', tip: '겨울 감성 가득! 양손으로 두 볼을 포근하게 감싸 보세요' },
      { emoji: '⭐', title: '트리 꼭대기 별 포즈', tip: '손가락을 활짝 펴서 얼굴 옆에서 반짝반짝!' },
      { emoji: '💝', title: '크리스마스 하트 선물', tip: '카메라를 향해 양손 하트를 쭉 내밀어 주세요' },
      { emoji: '😉', title: '산타 윙크 찰칵', tip: '한쪽 눈 윙크 + 손가락 브이로 사랑스럽게!' },
      { emoji: '🙏', title: '크리스마스 소원 빌기', tip: '두 손을 꼭 모으고 눈을 감거나 미소 지어 보세요' },
      { emoji: '🎉', title: '메리 크리스마스 만세!', tip: '양팔을 번쩍 들고 오늘 최고의 파티 표정!' },
    ],
  },
  {
    id: 'school-fest',
    name: '학교 축제',
    emoji: '🎓',
    badge: 'FESTIVAL',
    accentGradient: 'from-blue-500 via-indigo-500 to-amber-500',
    poses: [
      { emoji: '✌️', title: '축제 시작 브이!', tip: '카메라를 보며 가장 자신 있는 하이텐션 브이 포즈!' },
      { emoji: '🎤', title: '무대 위 열창 포즈', tip: '주먹을 마이크처럼 쥐고 축제 가수처럼 열창해 보세요!' },
      { emoji: '🤘', title: '락앤롤 페스티벌', tip: '손가락 락 사인! 축제 현장 열기를 그대로 담아봐요' },
      { emoji: '🫶', title: '우리 반 우정 하트', tip: '혼자 또는 친구와 함께 커다란 손하트 완성!' },
      { emoji: '🎓', title: '과잠·교복 깃 잡기', tip: '옷깃을 살짝 잡고 캠퍼스 화보 주인공처럼 시크하게!' },
      { emoji: '👏', title: '응원단 파이팅!', tip: '두 주먹 불끈 쥐고 우리 학교 응원하는 포즈!' },
      { emoji: '🌸', title: '청춘 꽃받침', tip: '두 손으로 턱을 감싸고 풋풋한 미소 발사!' },
      { emoji: '🤝', title: '어깨동무 베스트 프렌드', tip: '옆 친구랑 어깨를 딱 붙이고 활짝 웃어 보세요' },
      { emoji: '🏆', title: '오늘의 MVP 세리머니', tip: '트로피를 번쩍 들어 올린 것처럼 당당한 표정!' },
      { emoji: '✨', title: '불꽃놀이 감탄 포즈', tip: '하늘 위 불꽃놀이를 바라보듯 와~ 놀란 표정!' },
      { emoji: '🫰', title: 'K-하트 발사', tip: '엄지와 검지로 작은 하트를 쏙! 카메라 앞으로!' },
      { emoji: '🎊', title: '대동제 피날레 환호!', tip: '양손 번쩍! 소리 지르는 듯한 신나는 피날레!' },
    ],
  },
  {
    id: 'cute-sanrio',
    name: '귀염뽀짝',
    emoji: '🎀',
    badge: 'CUTE',
    accentGradient: 'from-pink-400 via-fuchsia-400 to-rose-400',
    poses: [
      { emoji: '🐱', title: '냥냥 고양이 귀', tip: '양손을 살짝 구부려 머리 위에 고양이 귀를 만들어요!' },
      { emoji: '🐰', title: '깡총 토끼 귀', tip: '머리 위로 양손 브이! 귀엽게 고개를 살짝 기울여요' },
      { emoji: '🫶', title: '볼하트 콕!', tip: '볼 옆에 반쪽 하트를 대고 달콤하게 미소 지어 봐요' },
      { emoji: '🎀', title: '손으로 리본 만들기', tip: '볼 옆이나 머리 위에서 리본 모양으로 찰칵!' },
      { emoji: '🧸', title: '곰돌이 앞발 포즈', tip: '양손 주먹을 턱 아래에 대고 몽글몽글 귀엽게!' },
      { emoji: '✌️', title: '트렌디 갸루 피스', tip: '손바닥이 위를 향하게 브이를 뒤집어 앞으로 쭉!' },
      { emoji: '🌷', title: '화사한 꽃받침', tip: '양손을 활짝 펴서 얼굴을 꽃처럼 받쳐 주세요' },
      { emoji: '😜', title: '메롱 장난꾸러기', tip: '한쪽 윙크와 함께 살짝 장난기 넘치는 표정!' },
      { emoji: '👉', title: '양볼 콕콕 찌르기', tip: '검지 손가락으로 양쪽 보조개를 콕 눌러 보세요' },
      { emoji: '☁️', title: '구름처럼 푹신 미소', tip: '두 눈을 반달처럼 접으며 가장 행복한 웃음!' },
      { emoji: '🍓', title: '상큼 턱 브이', tip: '턱 밑에 브이를 대고 상큼하게 카메라 응시!' },
      { emoji: '✨', title: '반짝반짝 요정 엔딩', tip: '양손을 얼굴 주변에서 반짝반짝 흔들며 마무리!' },
    ],
  },
  {
    id: 'couple-bestie',
    name: '커플·베프',
    emoji: '💖',
    badge: 'DUO',
    accentGradient: 'from-pink-500 via-rose-500 to-purple-500',
    poses: [
      { emoji: '🫶', title: '둘이 합쳐 큰 하트', tip: '서로 한쪽 팔씩 올려 머리 위로 커다란 하트를 만들어요!' },
      { emoji: '👉', title: '서로 볼 찌르기', tip: '옆 사람 볼을 검지로 콕! 찔린 사람은 귀여운 표정!' },
      { emoji: '🥰', title: '볼 맞대고 밀착 샷', tip: '머리를 가까이 맞대고 카메라를 보며 활짝!' },
      { emoji: '👀', title: '서로 쳐다보며 웃기', tip: '카메라 말고 서로 눈을 마주 보며 찐웃음 발사!' },
      { emoji: '✋', title: '하이파이브 직전!', tip: '서로 손바닥을 마주 대고 신나는 표정 지어 보세요' },
      { emoji: '🪞', title: '데칼코마니 거울 포즈', tip: '좌우 대칭으로 똑같은 포즈를 맞춰 보세요!' },
      { emoji: '🫰', title: '하트 교차 발사', tip: '서로 반대쪽을 향해 손하트를 짠!' },
      { emoji: '🤗', title: '어깨에 살짝 기대기', tip: '한 사람은 듬직하게, 한 사람은 어깨에 폭 기대기!' },
      { emoji: '😎', title: '시크한 콤비 포즈', tip: '둘이 팔짱을 끼거나 등을 맞대고 힙하게!' },
      { emoji: '💐', title: '한 명은 꽃받침, 한 명은 브이', tip: '서로 다른 귀여운 포즈로 케미 폭발!' },
      { emoji: '😉', title: '동시 윙크 도전', tip: '하나 둘 셋에 맞춰 둘 다 동시에 윙크!' },
      { emoji: '💖', title: '영원한 베프 만세!', tip: '가장 환하고 자연스러운 웃음으로 피날레!' },
    ],
  },
  {
    id: 'hip-y2k',
    name: '힙합·Y2K',
    emoji: '😎',
    badge: 'HIP',
    accentGradient: 'from-violet-500 via-fuchsia-500 to-cyan-400',
    poses: [
      { emoji: '😎', title: '무표정 시크 턱괴기', tip: '웃음기 쫙 빼고 한 손으로 턱을 괸 화보 무드!' },
      { emoji: '👉', title: '카메라 스웨그 저격', tip: '카메라 렌즈를 향해 손가락 총 쏘듯 쿨하게!' },
      { emoji: '🕶️', title: '선글라스 내리는 척', tip: '손으로 안경/선글라스를 살짝 내리며 강렬한 눈빛!' },
      { emoji: '🤘', title: 'Y2K 락 피스', tip: '고개를 15도 기울이고 시크하게 락 사인!' },
      { emoji: '🤚', title: '한쪽 눈 가리기', tip: '손바닥이나 브이로 한쪽 눈만 가린 몽환 컷!' },
      { emoji: '📸', title: '초근접 클로즈업', tip: '카메라 가까이 다가가서 당당한 눈맞춤!' },
      { emoji: '💪', title: '팔짱 끼고 45도 턴', tip: '몸을 살짝 옆으로 틀고 어깨 너머로 시크 응시!' },
      { emoji: '✌️', title: '거꾸로 Y2K 브이', tip: '눈 옆에 브이를 거꾸로 대고 힙한 윙크!' },
      { emoji: '🔥', title: '드랍 더 비트!', tip: '양손을 리듬 타듯 펼치고 자유로운 스트릿 바이브!' },
      { emoji: '⚡', title: '턱선 강조 컷', tip: '엄지와 검지로 턱선을 따라 엣지 있게 포즈!' },
      { emoji: '🎧', title: '헤드폰 리듬 감상', tip: '양손을 귀에 대고 음악에 취한 듯한 표정!' },
      { emoji: '👑', title: '오늘의 주인공 엔딩', tip: '가장 자신감 넘치는 표정으로 멋지게 마무리!' },
    ],
  },
  {
    id: 'comic-funny',
    name: '병맛·개그',
    emoji: '🤪',
    badge: 'FUNNY',
    accentGradient: 'from-amber-400 via-orange-500 to-pink-500',
    poses: [
      { emoji: '😱', title: '뭉크의 절규!', tip: '양손을 볼에 대고 입을 쩍 벌려 깜짝 놀란 표정!' },
      { emoji: '💥', title: '에네르기파 발사!', tip: '카메라를 향해 양손으로 기를 모아 발사!!' },
      { emoji: '🐡', title: '볼 빵빵 복어 얼굴', tip: '입 안에 바람을 가득 넣고 눈을 땡그랗게!' },
      { emoji: '👽', title: '외계인 더듬이', tip: '머리 위에 손가락 두 개 세우고 정색 표정!' },
      { emoji: '🦸', title: '슈퍼히어로 출동', tip: '한쪽 팔을 하늘로 쭉 뻗고 비장한 영웅 표정!' },
      { emoji: '🧐', title: '탐정 돋보기 눈빛', tip: '손으로 동그라미를 만들어 눈에 대고 카메라 관찰!' },
      { emoji: '🤪', title: '역대급 엽기 윙크', tip: '망가질수록 레전드! 눈·코·입 전부 힘주기!' },
      { emoji: '🕺', title: '과장된 댄스 타임', tip: '손가락 찌르기 디스코 댄스 포즈로 찰칵!' },
      { emoji: '🙅', title: '초상권 보호 X 포즈', tip: '팔로 커다란 X를 그리며 진지하게 카메라 응시!' },
      { emoji: '😤', title: '근엄·진지 왕 정색', tip: '절대 웃지 마세요! 가장 진지하고 웅장한 표정!' },
      { emoji: '🤸', title: '자유분방 기괴 포즈', tip: '팔다리를 마음대로 꺾어 예술 작품처럼!' },
      { emoji: '😂', title: '웃음 폭발 피날레', tip: '참았던 웃음을 터뜨리며 신나게 마무리!' },
    ],
  },
  {
    id: 'birthday',
    name: '생일파티',
    emoji: '🎂',
    badge: 'PARTY',
    accentGradient: 'from-yellow-400 via-pink-500 to-violet-500',
    poses: [
      { emoji: '👑', title: '오늘의 생일 왕관', tip: '양손으로 머리 위에 반짝이는 왕관을 써 보세요!' },
      { emoji: '🎂', title: '촛불 후~ 불기', tip: '앞에 케이크가 있다고 상상하며 입을 모아 후~!' },
      { emoji: '👉', title: '주인공은 바로 너!', tip: '생일 주인공을 향해 다 같이 손가락으로 가리키기!' },
      { emoji: '🎉', title: '폭죽 팡팡!', tip: '양손을 얼굴 옆에서 팡! 터뜨리듯 펼쳐 보세요!' },
      { emoji: '🙏', title: '생일 소원 빌기', tip: '두 손을 모으고 올해 꼭 이루고 싶은 소원 빌기!' },
      { emoji: '🥂', title: '파티 건배 짠!', tip: '가상의 샴페인 잔을 카메라 쪽으로 들어 올려요!' },
      { emoji: '🎁', title: '선물 언박싱 표정', tip: '가장 갖고 싶던 선물을 받은 듯한 감동 표정!' },
      { emoji: '💐', title: '꽃다발 안은 포즈', tip: '양팔로 꽃다발을 가득 안은 것처럼 우아하게!' },
      { emoji: '💘', title: '축하 하트 날리기', tip: '사랑 가득한 양손 하트를 주인공에게 발사!' },
      { emoji: '🎈', title: '풍선 타고 두둥실', tip: '한 손을 하늘 높이 뻗어 풍선을 잡은 듯한 포즈!' },
      { emoji: '🥳', title: '고깔모자 파티 바이브', tip: '한 손은 브이, 한 손은 볼하트로 생일 감성 풀충전!' },
      { emoji: '🎊', title: '해피 버스데이 대환호!', tip: '모두 함께 만세하며 최고의 생일 컷 완성!' },
    ],
  },
  {
    id: 'free',
    name: '자유 포즈',
    emoji: '📷',
    badge: 'FREE',
    accentGradient: 'from-zinc-600 to-zinc-800',
    poses: [],
  },
];

export function getConceptById(id: string): PoseConcept {
  return POSE_CONCEPTS.find((c) => c.id === id) || POSE_CONCEPTS[0];
}
