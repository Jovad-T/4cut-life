import type { PoseFigureType } from '../components/PoseFigureSvg';

export interface PosePrompt {
  emoji: string;
  title: string;
  tip: string;
  figure: PoseFigureType;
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
      { emoji: '🎅', title: '산타 모자 포즈', tip: '양손을 머리 위로 모아 뾰족한 산타 모자를 만들어 보세요!', figure: 'santa-hat' },
      { emoji: '🦌', title: '루돌프 뿔 만들기', tip: '양손을 활짝 펴서 머리 양옆에 루돌프 뿔을 짠!', figure: 'antlers' },
      { emoji: '🎁', title: '내가 오늘의 선물!', tip: '양손으로 턱을 받치고 리본 달린 선물처럼 환하게 웃어요', figure: 'flower-cup' },
      { emoji: '❄️', title: '첫눈 맞는 표정', tip: '양팔을 활짝 펼치고 하늘을 올려다보며 눈을 기다려요!', figure: 'hurray' },
      { emoji: '🎄', title: '인간 크리스마스 트리', tip: '양팔을 머리 위로 모아 커다란 트리 삼각형을 그려요', figure: 'santa-hat' },
      { emoji: '🔔', title: '징글벨 종 흔들기', tip: '양손을 얼굴 옆에 올리고 신나게 흔들며 찰칵!', figure: 'v-sign' },
      { emoji: '🧣', title: '추워요~ 두 볼 감싸기', tip: '겨울 감성 가득! 양손으로 두 볼을 포근하게 감싸 보세요', figure: 'cheek-warm' },
      { emoji: '⭐', title: '트리 꼭대기 별 포즈', tip: '머리 위로 양손을 올려 반짝이는 별 왕관을 만들어요!', figure: 'crown-head' },
      { emoji: '💝', title: '크리스마스 큰 하트', tip: '양팔로 머리 위에 커다란 하트를 그려 선물해 주세요', figure: 'big-heart' },
      { emoji: '😉', title: '산타 윙크 브이', tip: '한쪽 눈 윙크 + 양손 브이로 사랑스럽게!', figure: 'v-sign' },
      { emoji: '🙏', title: '크리스마스 소원 빌기', tip: '두 손을 가슴 앞에 꼭 모으고 미소 지어 보세요', figure: 'pray-wish' },
      { emoji: '🎉', title: '메리 크리스마스 만세!', tip: '양팔을 번쩍 들고 오늘 최고의 파티 표정!', figure: 'hurray' },
    ],
  },
  {
    id: 'school-fest',
    name: '학교 축제',
    emoji: '🎓',
    badge: 'FESTIVAL',
    accentGradient: 'from-blue-500 via-indigo-500 to-amber-500',
    poses: [
      { emoji: '✌️', title: '축제 시작 브이!', tip: '카메라를 보며 가장 자신 있는 하이텐션 브이 포즈!', figure: 'v-sign' },
      { emoji: '🎤', title: '무대 위 열창 포즈', tip: '주먹을 마이크처럼 쥐고 축제 가수처럼 열창해 보세요!', figure: 'mic-sing' },
      { emoji: '🤘', title: '락앤롤 페스티벌', tip: '한 팔을 높이 들고 축제 현장 열기를 그대로 담아봐요', figure: 'mic-sing' },
      { emoji: '🫶', title: '우리 반 우정 하트', tip: '친구와 함께 또는 혼자 머리 위로 커다란 하트 완성!', figure: 'duo-heart' },
      { emoji: '🎓', title: '과잠·교복 화보 포즈', tip: '한 손으로 턱을 괴고 캠퍼스 화보 주인공처럼 시크하게!', figure: 'chic-chin' },
      { emoji: '👏', title: '응원단 파이팅!', tip: '양팔을 번쩍 들고 우리 학교 응원하는 포즈!', figure: 'hurray' },
      { emoji: '🌸', title: '청춘 꽃받침', tip: '두 손으로 턱을 감싸고 풋풋한 미소 발사!', figure: 'flower-cup' },
      { emoji: '🤝', title: '베스트 프렌드 합체', tip: '옆 친구랑 가까이 붙어 함께 큰 하트를 만들어 보세요', figure: 'duo-heart' },
      { emoji: '🏆', title: '오늘의 MVP 왕관', tip: '머리 위에 왕관을 씌우듯 당당하고 환하게!', figure: 'crown-head' },
      { emoji: '✨', title: '불꽃놀이 감탄 포즈', tip: '양볼을 감싸 쥐고 불꽃놀이에 감탄하는 표정!', figure: 'cheek-warm' },
      { emoji: '👉', title: '카메라 저격 스웨그', tip: '카메라를 향해 자신 있게 손가락 포인트!', figure: 'point-cam' },
      { emoji: '🎊', title: '대동제 피날레 환호!', tip: '양손 번쩍! 소리 지르는 듯한 신나는 피날레!', figure: 'hurray' },
    ],
  },
  {
    id: 'cute-sanrio',
    name: '귀염뽀짝',
    emoji: '🎀',
    badge: 'CUTE',
    accentGradient: 'from-pink-400 via-fuchsia-400 to-rose-400',
    poses: [
      { emoji: '🐱', title: '냥냥 고양이 귀', tip: '양손을 살짝 구부려 머리 위에 고양이 귀를 만들어요!', figure: 'cat-ears' },
      { emoji: '🐰', title: '깡총 토끼 귀', tip: '머리 위로 양손 브이! 귀엽게 고개를 살짝 기울여요', figure: 'bunny-ears' },
      { emoji: '🫶', title: '볼하트 콕!', tip: '볼 옆에 하트를 대고 달콤하게 미소 지어 봐요', figure: 'cheek-heart' },
      { emoji: '🎀', title: '머리 위 리본 왕관', tip: '양손을 머리 위로 올려 리본·왕관처럼 찰칵!', figure: 'crown-head' },
      { emoji: '🧸', title: '곰돌이 꽃받침', tip: '양손으로 턱을 포근하게 받쳐 몽글몽글 귀엽게!', figure: 'flower-cup' },
      { emoji: '✌️', title: '트렌디 양손 브이', tip: '얼굴 양옆에 브이를 대고 상큼하게 윙크!', figure: 'v-sign' },
      { emoji: '🌷', title: '화사한 꽃받침', tip: '양손을 활짝 펴서 얼굴을 꽃처럼 받쳐 주세요', figure: 'flower-cup' },
      { emoji: '😜', title: '장난꾸러기 볼 감싸기', tip: '양손으로 두 볼을 쏙 감싸고 장난기 넘치는 표정!', figure: 'cheek-warm' },
      { emoji: '💖', title: '커다란 머리 위 하트', tip: '양팔을 둥글게 모아 사랑 가득 하트 완성!', figure: 'big-heart' },
      { emoji: '🙏', title: '반달 미소 소원 포즈', tip: '두 손을 모으고 눈을 반달처럼 접으며 웃어요!', figure: 'pray-wish' },
      { emoji: '🍓', title: '상큼 턱 브이', tip: '얼굴 옆에 브이를 대고 상큼하게 카메라 응시!', figure: 'v-sign' },
      { emoji: '✨', title: '반짝반짝 요정 엔딩', tip: '양팔을 펼치고 환하게 웃으며 마무리!', figure: 'hurray' },
    ],
  },
  {
    id: 'couple-bestie',
    name: '커플·베프',
    emoji: '💖',
    badge: 'DUO',
    accentGradient: 'from-pink-500 via-rose-500 to-purple-500',
    poses: [
      { emoji: '🫶', title: '둘이 합쳐 큰 하트', tip: '서로 바깥 팔을 올려 머리 위로 커다란 하트를 만들어요!', figure: 'duo-heart' },
      { emoji: '👉', title: '서로 볼하트 콕!', tip: '볼 옆에 하트를 만들고 가까이 붙어 찰칵!', figure: 'cheek-heart' },
      { emoji: '🥰', title: '밀착 꽃받침 투샷', tip: '머리를 가까이 맞대고 둘 다 꽃받침 포즈!', figure: 'flower-cup' },
      { emoji: '✌️', title: '거울 데칼코마니 브이', tip: '좌우 대칭으로 똑같이 브이 포즈를 맞춰 보세요!', figure: 'v-sign' },
      { emoji: '✋', title: '만세 하이파이브!', tip: '양팔을 높이 들고 신나는 하이파이브 표정!', figure: 'hurray' },
      { emoji: '🐱', title: '커플 고양이 귀', tip: '둘이 나란히 머리 위에 냥냥 고양이 귀!', figure: 'cat-ears' },
      { emoji: '🐰', title: '쌍둥이 토끼 귀', tip: '둘 다 머리 위로 토끼 귀 쫑긋!', figure: 'bunny-ears' },
      { emoji: '😎', title: '시크한 콤비 포즈', tip: '한 손으로 턱을 괴고 화보처럼 시크하게!', figure: 'chic-chin' },
      { emoji: '👉', title: '카메라 동시 저격', tip: '둘이 동시에 카메라를 향해 손가락 포인트!', figure: 'point-cam' },
      { emoji: '🧣', title: '볼 맞대고 감싸기', tip: '서로 볼을 가까이 대고 양손으로 얼굴 감싸기!', figure: 'cheek-warm' },
      { emoji: '🙏', title: '소원 빌기 투샷', tip: '두 손을 꼭 모으고 다정하게 미소 짓기!', figure: 'pray-wish' },
      { emoji: '💖', title: '영원한 베프 큰 하트!', tip: '다시 한 번 둘이 합쳐 완벽한 피날레 하트!', figure: 'duo-heart' },
    ],
  },
  {
    id: 'hip-y2k',
    name: '힙합·Y2K',
    emoji: '😎',
    badge: 'HIP',
    accentGradient: 'from-violet-500 via-fuchsia-500 to-cyan-400',
    poses: [
      { emoji: '😎', title: '무표정 시크 턱괴기', tip: '웃음기 쫙 빼고 한 손으로 턱을 괸 화보 무드!', figure: 'chic-chin' },
      { emoji: '👉', title: '카메라 스웨그 저격', tip: '카메라 렌즈를 향해 손가락 총 쏘듯 쿨하게!', figure: 'point-cam' },
      { emoji: '🤘', title: 'Y2K 락 피스', tip: '한 팔을 높이 올리고 시크하게 락 사인!', figure: 'mic-sing' },
      { emoji: '🙅', title: '시크 X 크로스', tip: '양팔을 가슴 앞에서 X자로 교차하고 카리스마 눈빛!', figure: 'cross-x' },
      { emoji: '✌️', title: '거꾸로 Y2K 브이', tip: '얼굴 옆에 브이를 대고 힙한 윙크!', figure: 'v-sign' },
      { emoji: '🔥', title: '드랍 더 비트!', tip: '양팔을 높이 들고 자유로운 스트릿 바이브!', figure: 'hurray' },
      { emoji: '💥', title: '힙합 에너지 포즈', tip: '양손을 앞으로 뻗어 강렬한 스웨그 컷!', figure: 'energy-blast' },
      { emoji: '👑', title: '오늘의 주인공 왕관', tip: '머리 위로 왕관 포즈! 자신감 넘치게!', figure: 'crown-head' },
      { emoji: '🎧', title: '헤드폰 리듬 감상', tip: '양손을 귀·볼 옆에 대고 음악에 취한 표정!', figure: 'cheek-warm' },
      { emoji: '😎', title: '턱선 강조 45도 컷', tip: '한 손으로 턱을 가볍게 받치고 시크 응시!', figure: 'chic-chin' },
      { emoji: '👉', title: '카메라 클로즈업 저격', tip: '렌즈 가까이 다가가 손가락으로 콕!', figure: 'point-cam' },
      { emoji: '🔥', title: '스웨그 만세 엔딩', tip: '가장 자신감 넘치는 표정으로 멋지게 마무리!', figure: 'hurray' },
    ],
  },
  {
    id: 'comic-funny',
    name: '병맛·개그',
    emoji: '🤪',
    badge: 'FUNNY',
    accentGradient: 'from-amber-400 via-orange-500 to-pink-500',
    poses: [
      { emoji: '😱', title: '뭉크의 절규!', tip: '양손을 볼에 대고 입을 쩍 벌려 깜짝 놀란 표정!', figure: 'cheek-warm' },
      { emoji: '💥', title: '에네르기파 발사!', tip: '카메라를 향해 양손으로 기를 모아 발사!!', figure: 'energy-blast' },
      { emoji: '🙅', title: '초상권 보호 X 포즈', tip: '양팔로 커다란 X를 그리며 진지하게 카메라 응시!', figure: 'cross-x' },
      { emoji: '👽', title: '외계인 더듬이', tip: '머리 위에 손가락 두 개 세우고 진지 정색!', figure: 'bunny-ears' },
      { emoji: '🦸', title: '슈퍼히어로 출동', tip: '양팔을 하늘로 쭉 뻗고 비장한 영웅 표정!', figure: 'hurray' },
      { emoji: '🦌', title: '사슴 뿔 진지 컷', tip: '양손을 뿔처럼 활짝 펴고 절대 웃지 마세요!', figure: 'antlers' },
      { emoji: '👉', title: '범인은 바로 너!', tip: '명탐정처럼 카메라를 향해 강렬하게 삿대질!', figure: 'point-cam' },
      { emoji: '🎤', title: '고음 폭발 열창', tip: '가상 마이크 잡고 온몸으로 고음 지르는 표정!', figure: 'mic-sing' },
      { emoji: '🙏', title: '제발 잘 나오게 해주세요', tip: '두 손을 간절하게 모으고 우스꽝스러운 표정!', figure: 'pray-wish' },
      { emoji: '👑', title: '근엄·진지 왕 포즈', tip: '머리 위 왕관 포즈에 가장 거만한 표정!', figure: 'crown-head' },
      { emoji: '💥', title: '초필살기 한 번 더!', tip: '양손을 앞으로 모아 강렬한 빔 발사!', figure: 'energy-blast' },
      { emoji: '😂', title: '웃음 폭발 만세!', tip: '참았던 웃음을 터뜨리며 신나게 마무리!', figure: 'hurray' },
    ],
  },
  {
    id: 'birthday',
    name: '생일파티',
    emoji: '🎂',
    badge: 'PARTY',
    accentGradient: 'from-yellow-400 via-pink-500 to-violet-500',
    poses: [
      { emoji: '👑', title: '오늘의 생일 왕관', tip: '양손으로 머리 위에 반짝이는 왕관을 써 보세요!', figure: 'crown-head' },
      { emoji: '🙏', title: '생일 소원 빌기', tip: '두 손을 모으고 올해 꼭 이루고 싶은 소원 빌기!', figure: 'pray-wish' },
      { emoji: '👉', title: '주인공은 바로 너!', tip: '생일 주인공 또는 카메라를 향해 손가락 포인트!', figure: 'point-cam' },
      { emoji: '🎉', title: '폭죽 팡팡 만세!', tip: '양손을 하늘로 팡! 터뜨리듯 펼쳐 보세요!', figure: 'hurray' },
      { emoji: '🎁', title: '내가 생일 선물!', tip: '양손으로 턱을 받치고 환한 꽃받침 미소!', figure: 'flower-cup' },
      { emoji: '🫶', title: '생일 축하 큰 하트', tip: '양팔로 머리 위에 커다란 축하 하트 완성!', figure: 'big-heart' },
      { emoji: '😱', title: '서프라이즈 감동 표정', tip: '양손으로 볼을 감싸 쥐고 깜짝 놀란 감동 표정!', figure: 'cheek-warm' },
      { emoji: '✌️', title: '고깔모자 파티 브이', tip: '양손 브이로 생일 파티 감성 풀충전!', figure: 'v-sign' },
      { emoji: '💖', title: '볼하트 축하 샷', tip: '사랑 가득한 볼하트를 주인공에게 발사!', figure: 'cheek-heart' },
      { emoji: '🎤', title: '생일 축하 노래 열창', tip: '마이크를 쥐고 생일 축하 노래를 불러 보세요!', figure: 'mic-sing' },
      { emoji: '🫶', title: '함께 만드는 우정 하트', tip: '친구랑 둘이 합쳐 커다란 하트 찰칵!', figure: 'duo-heart' },
      { emoji: '🎊', title: '해피 버스데이 대환호!', tip: '모두 함께 만세하며 최고의 생일 컷 완성!', figure: 'hurray' },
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
