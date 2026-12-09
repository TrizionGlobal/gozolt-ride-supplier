/*import { redirect } from 'next/navigation';

export default function Home() {
  redirect('/login');
}*/


'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';

type SupplierService =
  | 'CAB'
  | 'CAR_RENTAL'
  | 'BIKE_RENTAL'
  | 'QUICK_SERVICES'
  | 'AIRPORT_TRANSFER'
  | 'RESTAURANT'
  | 'GROCERY_STORE';

const services = [
  {
    type: 'CAB' as SupplierService,
    title: 'Cab Booking',
    description:
      'Manage fleet operations, drivers and passenger ride bookings.',
    image: '/cab-booking-icon.png',
  },
  {
    type: 'CAR_RENTAL' as SupplierService,
    title: 'Car Rentals',
    description:
      'Manage rental vehicles, reservations and customer handovers.',
    image: '/car-rental-icon.png',
  },
  {
    type: 'BIKE_RENTAL' as SupplierService,
    title: 'Bike Rentals',
    description:
      'Manage bike inventory, rental bookings and vehicle operations.',
    image: '/bike-rental-icon.png',
  },
  {
    type: 'QUICK_SERVICES' as SupplierService,
    title: 'Quick Services',
    description:
      'Manage local professionals, customer requests and service bookings.',
    image: '/quick-services-icon.png',
  },
  {
    type: 'AIRPORT_TRANSFER' as SupplierService,
    title: 'Airport Transport',
    description:
      'Manage airport transfers, chauffeurs, flight schedules and bookings.',
    image: '/airport-transfers-icon.png',
  },
  {
    type: 'RESTAURANT' as SupplierService,
    title: 'Food & Restaurants',
    description:
      'Manage restaurant profile, menus, dishes, variants and incoming food orders.',
    image: '/restaurants-service-icon.png',
  },
  {
    type: 'GROCERY_STORE' as SupplierService,
    title: 'Grocery Stores',
    description:
      'Manage grocery catalogue, item substitutions, stock and customer orders.',
    image: '/grocery-stores-service-icon.png',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'register') {
      setMode('register');
    }
  }, []);

  const { isAuthenticated, user, isLoading } = useAuthStore();

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const service = user.registeredService;
      if (service === 'CAB') router.push('/dashboard');
      else if (service === 'CAR_RENTAL' || service === 'RENTAL') router.push('/car-rentals/dashboard');
      else if (service === 'BIKE_RENTAL') router.push('/bike-rentals/dashboard');
      else if (service === 'QUICK_SERVICES') router.push('/quick-services/dashboard');
      else if (service === 'AIRPORT_TRANSFER') router.push('/airport-transfers/dashboard');
      else if (service === 'RESTAURANT') router.push('/restaurants/dashboard');
      else if (service === 'GROCERY_STORE') router.push('/grocery-stores/dashboard');
    }
  }, [isAuthenticated, isLoading, user, router]);

  const selectService = (service: SupplierService) => {
    localStorage.removeItem('gozolt-selected-quick-services');
    localStorage.removeItem('quick-services-access-mode');
    localStorage.setItem('gozolt-selected-service', service);

    if (mode === 'register') {
      if (service === 'QUICK_SERVICES') {
        router.push('/quick-services-selection');
      } else {
        router.push(`/register?service=${service}`);
      }
      return;
    }

    router.push(`/login?service=${service}`);
  };

  return (
    <main className="min-h-screen bg-black px-6 py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 text-center">
          <Image
            src="/logo.png"
            alt="GOZOLT"
            width={180}
            height={80}
            className="mx-auto h-auto object-contain"
            priority
          />

          <h1 className="mt-8 text-xl font-black text-white md:text-5xl">
            {mode === 'register' ? (
              <>Select a service to <span className="text-[#FCD223]">Register</span></>
            ) : (
              <>Welcome to GOZOLT <span className="text-[#FCD223]">Supplier Portal</span></>
            )}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-[#A1A1AA]">
            {mode === 'register'
              ? 'Select the service you want to provide through GOZOLT.'
              : 'Select the service you want to provide and manage through GOZOLT.'}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-5">
          {services.map((service) => (
            <button
              key={service.type}
              type="button"
              onClick={() => selectService(service.type)}
              className="group relative flex w-full flex-col justify-between rounded-2xl border border-[#27272A] bg-[#111111] p-6 text-center transition-all hover:-translate-y-1 hover:border-[#FCD223] hover:bg-[#161616] hover:shadow-[0_0_30px_rgba(252,210,35,0.12)] sm:w-[260px]"
            >
              <div>
                <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-[#27272A] bg-white">
                  <Image
                    src={service.image}
                    alt={service.title}
                    width={64}
                    height={64}
                    className="h-full w-full object-cover"
                  />
                </div>

                <h2 className="mt-4 text-lg font-bold text-white">
                  {service.title}
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                  {service.description}
                </p>
              </div>

              <div className="mt-6 w-full rounded-xl bg-[#FCD223] px-4 py-2.5 text-sm font-bold text-black transition-colors group-hover:bg-[#E5B800]">
                Continue
              </div>
            </button>
          ))}
        </div>

        <p className="mt-10 text-center text-xs text-[#71717A]">
          Powered by Primooo Global Ltd
        </p>
      </div>
    </main>
  );
}