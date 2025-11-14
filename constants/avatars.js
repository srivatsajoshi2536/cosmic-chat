// Pokemon Avatar Constants
// You can replace these URLs with your own Pokemon images

export const POKEMON_AVATARS = [
  {
    id: 'pikachu',
    name: 'Pikachu',
    // Replace with your image URL or local path
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
    color: ['#FFD700', '#FFA500'],
  },
  {
    id: 'charizard',
    name: 'Charizard',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png',
    color: ['#FF6B00', '#FF0000'],
  },
  {
    id: 'bulbasaur',
    name: 'Bulbasaur',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/1.png',
    color: ['#00FF00', '#008800'],
  },
  {
    id: 'squirtle',
    name: 'Squirtle',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/7.png',
    color: ['#00D9FF', '#0080FF'],
  },
  {
    id: 'jigglypuff',
    name: 'Jigglypuff',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/39.png',
    color: ['#FFB6C1', '#FF69B4'],
  },
  {
    id: 'mewtwo',
    name: 'Mewtwo',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png',
    color: ['#9B59B6', '#8E44AD'],
  },
  {
    id: 'eevee',
    name: 'Eevee',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/133.png',
    color: ['#D2B48C', '#A0826D'],
  },
  {
    id: 'snorlax',
    name: 'Snorlax',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/143.png',
    color: ['#2C3E50', '#34495E'],
  },
  {
    id: 'gengar',
    name: 'Gengar',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/94.png',
    color: ['#6A0DAD', '#4B0082'],
  },
  {
    id: 'dragonite',
    name: 'Dragonite',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/149.png',
    color: ['#FFA500', '#FF8C00'],
  },
  {
    id: 'lucario',
    name: 'Lucario',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/448.png',
    color: ['#0080FF', '#004080'],
  },
  {
    id: 'gyarados',
    name: 'Gyarados',
    uri: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/130.png',
    color: ['#00509E', '#003366'],
  },
];

// Helper function to get avatar by ID
export const getAvatarById = (id) => {
  return POKEMON_AVATARS.find(avatar => avatar.id === id) || POKEMON_AVATARS[0];
};

// Helper function to get avatar URI
export const getAvatarUri = (avatarId) => {
  const avatar = getAvatarById(avatarId);
  return avatar.uri;
};

// Helper function to get avatar colors
export const getAvatarColors = (avatarId) => {
  const avatar = getAvatarById(avatarId);
  return avatar.color;
};

