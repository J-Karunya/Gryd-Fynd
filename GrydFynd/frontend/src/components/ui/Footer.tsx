import Link from 'next/link';

/**
 * GrydFynd Footer
 */
export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Brand */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-brand-600 rounded-md flex items-center justify-center">
              <span className="text-white font-bold text-xs">G</span>
            </div>
            <span className="font-bold text-gray-900">
              Gryd<span className="text-brand-600">Fynd</span>
            </span>
          </div>

          {/* Links */}
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <Link href="/search" className="hover:text-gray-900 transition-colors">Find Venues</Link>
            <Link href="/bookings" className="hover:text-gray-900 transition-colors">My Bookings</Link>
            <Link href="/owner/onboarding" className="hover:text-gray-900 transition-colors">For Turf Owners</Link>
            <a href="mailto:support@grydfynd.in" className="hover:text-gray-900 transition-colors">Contact</a>
          </div>

          {/* Copyright */}
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} GrydFynd. Made in India 🇮🇳
          </p>
        </div>
      </div>
    </footer>
  );
}
