export interface MotivationAvatar {
  id: string;
  name: string;
  series: string;
  motto: string;
  gender: 'male' | 'female';
  image: string;
}

export const AVATAR_CATALOGUE: MotivationAvatar[] = [
  {
    id: 'sung-jinwoo',
    name: 'Sung Jinwoo',
    series: 'Solo Leveling',
    motto: 'Arise. Level up every single day.',
    gender: 'male',
    image: '/avatars/male/sung-jinwoo.png',
  },
  {
    id: 'toji-fushiguro',
    name: 'Toji Fushiguro',
    series: 'Jujutsu Kaisen',
    motto: 'Pure physical mastery & focus.',
    gender: 'male',
    image: '/avatars/male/toji-fushiguro.png',
  },
  {
    id: 'kokushibo',
    name: 'Kokushibo',
    series: 'Demon Slayer',
    motto: 'Relentless discipline. Zero excuses.',
    gender: 'male',
    image: '/avatars/male/kokushibo.png',
  },
  {
    id: 'roronoa-zoro',
    name: 'Roronoa Zoro',
    series: 'One Piece',
    motto: 'Unbreakable willpower & grit.',
    gender: 'male',
    image: '/avatars/male/roronoa-zoro.png',
  },
];

export function getAvatarById(id?: string | null): MotivationAvatar | null {
  if (!id) return null;
  return AVATAR_CATALOGUE.find((a) => a.id === id) || null;
}
