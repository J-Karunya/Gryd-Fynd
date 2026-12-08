import Link from 'next/link';

export default function HeroSection() {
  return (
    <section className="relative bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            Book Sports Facilities{' '}
            <span className="text-brand-600">Instantly</span>
          </h1>

          <p className="text-lg sm:text-xl text-gray-600 mb-10 leading-relaxed">
            GrydFynd connects players with turf owners across India.
            Discover venues, check live availability, and reserve your preferred slot online.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/search" className="btn-primary w-full sm:w-auto text-center">
              Explore Venues
            </Link>
            <Link href="/register?role=owner" className="btn-secondary w-full sm:w-auto text-center">
              I&apos;m a Turf Owner →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
