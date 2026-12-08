import {
  BoltIcon,
  BuildingVenueIcon,
  CalendarIcon,
  ChartBarIcon,
  CreditCardIcon,
  UsersIcon,
} from '@/components/ui/Icons';

const features = [
  {
    Icon: CalendarIcon,
    title: 'Unified Calendar',
    description:
      'Every booking channel — walk-ins, phone, and online reservations — updates a single schedule.',
  },
  {
    Icon: BoltIcon,
    title: 'Live Availability',
    description:
      'Slot availability stays current across every ground so players only see open timings.',
  },
  {
    Icon: CreditCardIcon,
    title: 'Seamless Payments',
    description:
      'Accept UPI, cards, netbanking, and wallets with automatic booking receipts.',
  },
  {
    Icon: BuildingVenueIcon,
    title: 'Multi-Sport Venues',
    description:
      'Manage football turfs, cricket nets, badminton courts, and multi-ground arenas in one place.',
  },
  {
    Icon: UsersIcon,
    title: 'Team & Staff Access',
    description:
      'Invite ground staff and venue managers with clear operational permissions.',
  },
  {
    Icon: ChartBarIcon,
    title: 'Settlements & Statements',
    description:
      'Track earnings, cancellations, refunds, and settlement batches transparently.',
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="bg-gray-50 py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Built for Indian sports facilities
          </h2>
          <p className="text-base text-gray-600 max-w-2xl mx-auto">
            Everything facility owners and players need for smooth court booking and daily operations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => {
            const Icon = feature.Icon;
            return (
              <div key={feature.title} className="card hover:shadow-md transition-shadow duration-200">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 border border-brand-200/70 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
