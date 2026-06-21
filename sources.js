const IPTV_SOURCES = {
  playlists: [
    {
      name: 'BDIX IPTV',
      url: 'https://raw.githubusercontent.com/abusaeeidx/Mrgify-BDIX-IPTV/main/playlist.m3u',
    },
    {
      name: 'BDIX IPTV 222',
      url: 'https://github.com/ahan443/FAST-IPTV/blob/main/FIFA.m3u',
    },
    {
      name: 'BDIX IPTV 333',
      url: 'https://iptv-org.github.io/iptv/languages/ben.m3u',
    },
  ],

  channels: [
    // Example manual channels:
    // {
    //   name: "Somoy TV",
    //   url: "https://example.com/somoy.m3u8",
    //   category: "News",
    //   group: "Bangla TV",
    //   logo: "https://example.com/somoy.png"
    // }
  ],
};

/*
    Playlist/manual channel যেগুলোর category তুমি fixed করতে চাও,
    এখানে channel name -> category map করে দাও।
  
    Allowed categories:
    - Bangla
    - FIFA
    - Kids
    - Global
    - News
    - Indian
    - Entertainment
  */
const CATEGORY_RULES = {
  // Bangla
  BTV: 'Bangla',
  'Channel i': 'Bangla',
  'ATN Bangla': 'Bangla',
  'Ekushey TV': 'Bangla',
  NTV: 'Bangla',
  RTV: 'Bangla',
  'Deepto TV': 'Bangla',
  'Boishakhi TV': 'Bangla',
  'Bangla Vision': 'Bangla',
  'Somoy TV': 'News',
  'Jamuna TV': 'News',
  'ATN News': 'News',
  'Independent TV': 'News',
  'DBC News': 'News',
  'Channel 24': 'News',
  'ATN News': 'Bangla',












  
  // Sports / FIFA
  'T Sports': 'FIFA',
  'Sony Sports Ten 1': 'FIFA',
  'Sony Sports Ten 2': 'FIFA',
  'Sony Sports Ten 3': 'FIFA',
  'Star Sports 1': 'FIFA',
  'Star Sports 2': 'FIFA',

  // Kids
  'Cartoon Network': 'Kids',
  Pogo: 'Kids',
  Nick: 'Kids',
  'Disney Channel': 'Kids',

  // Indian
  'Star Jalsha': 'Indian',
  'Zee Bangla': 'Indian',
  'Sony Aath': 'Indian',
  'Colors Bangla': 'Indian',

  // Entertainment
  HBO: 'Entertainment',
  'Sony Max': 'Entertainment',
  'Star Gold': 'Entertainment',
  'Zee Cinema': 'Entertainment',
};
