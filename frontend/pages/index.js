import Head from 'next/head';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-blue-50 to-white flex flex-col">
      <Head>
        <title>Viz by Vybez</title>
      </Head>
      {/* Hero Section */}
      <header className="flex-1 flex flex-col items-center justify-center text-center px-4 pt-24 pb-12">
        <h1 className="text-5xl sm:text-6xl font-extrabold text-gray-900 mb-4 drop-shadow">Viz by Vybez</h1>
        <p className="text-xl text-gray-700 mb-6 max-w-2xl mx-auto">A next-gen video platform for original, creative, and community-driven content. No brainrot. No AI spam. Just real creators and real stories.</p>
        <div className="flex flex-wrap gap-4 justify-center mb-8">
          <a href="/discover" className="px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold shadow hover:bg-purple-700 transition">Discover</a>
          <a href="/playlists" className="px-6 py-3 bg-pink-500 text-white rounded-lg font-semibold shadow hover:bg-pink-600 transition">Playlists</a>
          <a href="/studio" className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold shadow hover:bg-blue-700 transition">Studio</a>
          <a href="/login" className="px-6 py-3 bg-gray-900 text-white rounded-lg font-semibold shadow hover:bg-gray-800 transition">Login / Signup</a>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 justify-center mt-4">
          <div className="bg-white/80 rounded-lg shadow p-4 flex-1 min-w-[220px]">
            <div className="font-bold text-lg text-purple-700 mb-1">No Brainrot</div>
            <div className="text-gray-600 text-sm">Only thoughtful, creative, and original videos. No low-effort spam.</div>
          </div>
          <div className="bg-white/80 rounded-lg shadow p-4 flex-1 min-w-[220px]">
            <div className="font-bold text-lg text-blue-700 mb-1">No AI Content</div>
            <div className="text-gray-600 text-sm">Every video is made by a real person. No generative AI, no deepfakes.</div>
          </div>
          <div className="bg-white/80 rounded-lg shadow p-4 flex-1 min-w-[220px]">
            <div className="font-bold text-lg text-green-700 mb-1">Community First</div>
            <div className="text-gray-600 text-sm">Collaborate, curate, and connect with friends. Build playlists, series, and more.</div>
          </div>
        </div>
      </header>
      {/* Feature Grid */}
      <section className="max-w-5xl mx-auto py-12 px-4">
        <h2 className="text-2xl font-bold text-center mb-8">Why creators love Viz by Vybez</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center">
            <span className="text-4xl mb-2">🎬</span>
            <div className="font-bold text-lg mb-1">Series & Playlists</div>
            <div className="text-gray-600 text-sm text-center">Organize your videos into Series, Mixtapes, Stacks, and Lists. Curate and share collections your way.</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center">
            <span className="text-4xl mb-2">🔒</span>
            <div className="font-bold text-lg mb-1">Privacy & Control</div>
            <div className="text-gray-600 text-sm text-center">You decide who sees your videos. Public, private, or scheduled drops—your content, your rules.</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center">
            <span className="text-4xl mb-2">💬</span>
            <div className="font-bold text-lg mb-1">Real Community</div>
            <div className="text-gray-600 text-sm text-center">Comment, upvote, and connect. No bots, no spam—just real people and real conversations.</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center">
            <span className="text-4xl mb-2">📈</span>
            <div className="font-bold text-lg mb-1">Creator Analytics</div>
            <div className="text-gray-600 text-sm text-center">Track your growth with detailed stats on views, engagement, and more. Built for creators, not advertisers.</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center">
            <span className="text-4xl mb-2">🖼️</span>
            <div className="font-bold text-lg mb-1">Profile Customization</div>
            <div className="text-gray-600 text-sm text-center">Personalize your channel with banners, bios, and avatars. Stand out and express yourself.</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center">
            <span className="text-4xl mb-2">⚡</span>
            <div className="font-bold text-lg mb-1">Fast & Modern</div>
            <div className="text-gray-600 text-sm text-center">Lightning-fast, mobile-friendly, and beautiful. Built with the latest tech for a smooth experience.</div>
          </div>
        </div>
      </section>

      {/* Screenshots Section */}
      <section className="max-w-5xl mx-auto py-12 px-4">
        <h2 className="text-2xl font-bold text-center mb-8">See it in action</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="flex flex-col items-center">
            <img src="/screenshots/discover.png" alt="Discover Page Screenshot" className="rounded-lg shadow mb-2 w-full max-w-md" />
            <div className="text-gray-600 text-sm">Discover trending and new videos, curated by the community.</div>
          </div>
          <div className="flex flex-col items-center">
            <img src="/screenshots/studio.png" alt="Studio Page Screenshot" className="rounded-lg shadow mb-2 w-full max-w-md" />
            <div className="text-gray-600 text-sm">Manage your channel, upload videos, and track analytics in Viz Studio.</div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-3xl mx-auto py-12 px-4">
        <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-6">
          <div>
            <div className="font-semibold text-gray-800">Is Viz by Vybez really AI-free?</div>
            <div className="text-gray-600 text-sm">Yes! All videos are made by real people. We do not allow generative AI or deepfake content.</div>
          </div>
          <div>
            <div className="font-semibold text-gray-800">How do playlists work?</div>
            <div className="text-gray-600 text-sm">You can create Series, Mixtapes, Stacks, and Lists to organize and share your favorite videos.</div>
          </div>
          <div>
            <div className="font-semibold text-gray-800">Can I customize my profile?</div>
            <div className="text-gray-600 text-sm">Absolutely! Add a bio, avatar, and banner to make your channel your own.</div>
          </div>
          <div>
            <div className="font-semibold text-gray-800">Is it free to use?</div>
            <div className="text-gray-600 text-sm">Yes, Viz by Vybez is free for creators and viewers.</div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center text-gray-400 text-xs py-4 border-t bg-white/60">
        &copy; {new Date().getFullYear()} Viz by Vybez. All rights reserved.
      </footer>
    </div>
  );
}
