const DEFAULT_CAPABILITIES = [
  { title: 'Video Editing', iconName: 'Video', gradient: 'from-pink-500 via-rose-500 to-orange-500', textColor: 'text-pink-400', glowColor: 'rgba(236,72,153,0.8)', items: ['TikTok', 'YouTube', 'LinkedIn', 'Snapchat', 'Netflix Style', 'Instagram'] },
  { title: 'React Video', iconName: 'Clapperboard', gradient: 'from-red-500 via-orange-500 to-yellow-500', textColor: 'text-orange-400', glowColor: 'rgba(239,68,68,0.8)', items: ['Remotion', 'Dynamic Web', 'Animated Titles', 'Intro Makers'] },
  { title: 'Cyber Security', iconName: 'Shield', gradient: 'from-red-600 via-rose-600 to-pink-600', textColor: 'text-rose-500', glowColor: 'rgba(225,29,72,0.8)', items: ['Ethical Hacking', 'Penetration Testing', 'Network Security', 'Kali Linux'] },
  { title: 'Frontend', iconName: 'Code', gradient: 'from-cyan-400 via-blue-500 to-indigo-500', textColor: 'text-cyan-400', glowColor: 'rgba(34,211,238,0.8)', items: ['React & Vite', 'HTML/CSS', 'JavaScript', 'Tailwind', 'Vue.js'] },
  { title: 'Backend', iconName: 'Database', gradient: 'from-emerald-400 via-green-500 to-teal-500', textColor: 'text-emerald-400', glowColor: 'rgba(16,185,129,0.8)', items: ['Node.js', 'Python', 'Java', 'PHP', 'C#', 'MongoDB'] },
  { title: 'AI & Apps', iconName: 'Cpu', gradient: 'from-purple-500 via-fuchsia-500 to-pink-500', textColor: 'text-purple-400', glowColor: 'rgba(168,85,247,0.8)', items: ['AI Chatbots', 'OpenAI API', 'Mobile Apps', 'Data Scraping'] },
  { title: 'Media', iconName: 'Globe', gradient: 'from-sky-400 via-blue-500 to-indigo-500', textColor: 'text-sky-400', glowColor: 'rgba(14,165,233,0.8)', items: ['Social Media', 'Podcast', 'Broadcasting', 'Live Streams'] },
  { title: 'Books', iconName: 'Book', gradient: 'from-amber-400 via-orange-500 to-red-500', textColor: 'text-amber-400', glowColor: 'rgba(245,158,11,0.8)', items: ['E-Books', 'PDF Design', 'Novels', 'Manuscripts'] },
  { title: 'Translation', iconName: 'Languages', gradient: 'from-yellow-400 via-amber-500 to-orange-500', textColor: 'text-yellow-400', glowColor: 'rgba(234,179,8,0.8)', items: ['English to Amharic', 'Amharic to English', 'Oromo', 'Localization'] },
  { title: 'Microsoft', iconName: 'FileText', gradient: 'from-blue-600 via-indigo-600 to-purple-600', textColor: 'text-blue-400', glowColor: 'rgba(59,130,246,0.8)', items: ['Word Expert', 'Excel Data', 'PowerPoint', 'Office 365'] },
  { title: 'Graphics', iconName: 'Settings', gradient: 'from-orange-400 via-red-500 to-pink-500', textColor: 'text-orange-400', glowColor: 'rgba(249,115,22,0.8)', items: ['Logo Design', 'Photoshop', 'Illustrator', 'UI/UX'] },
];
module.exports = { DEFAULT_CAPABILITIES };

// ─────────────────────────────────────────────────────────
// DEFAULT PROMOTIONS (TV Show section on Home)
// ─────────────────────────────────────────────────────────
const DEFAULT_PROMOTIONS = [
  { title: 'Video Editing', tagline: 'Cut. Edit. Go Viral.', desc: 'Cinematic cuts, color grading, and viral short-form content for TikTok, YouTube, and Instagram.', ticker: 'Available for Freelance', iconName: 'Video', gradient: 'from-pink-500 via-rose-500 to-orange-500', textColor: 'text-pink-400', glowColor: 'rgba(236,72,153,0.8)' },
  { title: 'React Video', tagline: 'Code Your Creativity.', desc: 'Programmatic video generation using Remotion. Dynamic, data-driven animations for modern web.', ticker: 'Code Meets Cinema', iconName: 'Clapperboard', gradient: 'from-red-500 via-orange-500 to-yellow-500', textColor: 'text-orange-400', glowColor: 'rgba(239,68,68,0.8)' },
  { title: 'Cyber Security', tagline: 'Hack The Planet.', desc: 'Ethical hacking, penetration testing, and securing digital infrastructures against modern threats.', ticker: 'Securing the Future', iconName: 'Shield', gradient: 'from-red-600 via-rose-600 to-pink-600', textColor: 'text-rose-500', glowColor: 'rgba(225,29,72,0.8)' },
  { title: 'Frontend Dev', tagline: 'Pixel Perfect Reality.', desc: 'Building blazing-fast, responsive, and interactive user interfaces with React, Tailwind, and Vite.', ticker: 'Pixel Perfect Delivery', iconName: 'Code', gradient: 'from-cyan-400 via-blue-500 to-indigo-500', textColor: 'text-cyan-400', glowColor: 'rgba(34,211,238,0.8)' },
  { title: 'Backend Dev', tagline: 'The Engine Room.', desc: 'Scalable architecture, robust APIs, and seamless database management using Node.js, Python, and MongoDB.', ticker: 'Scalable Architecture', iconName: 'Database', gradient: 'from-emerald-400 via-green-500 to-teal-500', textColor: 'text-emerald-400', glowColor: 'rgba(16,185,129,0.8)' },
  { title: 'AI & Apps', tagline: 'The Future is Now.', desc: 'Integrating OpenAI, building intelligent chatbots, and crafting cross-platform mobile applications.', ticker: 'Building Tomorrow', iconName: 'Cpu', gradient: 'from-purple-500 via-fuchsia-500 to-pink-500', textColor: 'text-purple-400', glowColor: 'rgba(168,85,247,0.8)' },
  { title: 'Media', tagline: 'Broadcast to the World.', desc: 'Social media strategy, podcast production, live streaming, and digital broadcasting.', ticker: 'Going Global', iconName: 'Globe', gradient: 'from-sky-400 via-blue-500 to-indigo-500', textColor: 'text-sky-400', glowColor: 'rgba(14,165,233,0.8)' },
  { title: 'Books', tagline: 'Stories That Change Lives.', desc: 'E-book design, PDF formatting, manuscript editing, and publishing for authors and creators.', ticker: 'Crafting Stories', iconName: 'Book', gradient: 'from-amber-400 via-orange-500 to-red-500', textColor: 'text-amber-400', glowColor: 'rgba(245,158,11,0.8)' },
];

const DEFAULT_SIDEBAR = [
  { label: 'Home', iconName: 'Home', url: '/', gradient: 'from-cyan-400 to-blue-500', isPremium: false },
  { label: 'Dashboard', iconName: 'LayoutDashboard', url: '/dashboard', gradient: 'from-purple-400 to-pink-500', isPremium: true },
  { label: 'Projects', iconName: 'FolderOpen', url: '/projects', gradient: 'from-emerald-400 to-teal-500', isPremium: true },
  { label: 'Skills', iconName: 'BarChart2', url: '/skills', gradient: 'from-orange-400 to-red-500', isPremium: true },
];

module.exports = { DEFAULT_CAPABILITIES, DEFAULT_PROMOTIONS, DEFAULT_SIDEBAR };