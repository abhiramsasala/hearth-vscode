import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  Bot,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Coffee,
  CreditCard,
  Flame,
  GlassWater,
  Heart,
  MapPin,
  Menu,
  Mail,
  LockKeyhole,
  Landmark,
  Eye,
  EyeOff,
  LogIn,
  Search,
  Sparkles,
  Star,
  Smartphone,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import {
  authenticateUser,
  getActiveUser,
  isValidPhone,
  normalizeIdentifier,
  requestOtp,
  signOut as authSignOut,
  verifyOtp,
} from './auth'

type Category = 'All' | 'Cafe' | 'Restaurant' | 'Pub'

type MenuItem = {
  name: string
  description: string
  price: string
}

type MenuSection = {
  title: string
  items: MenuItem[]
}

type Place = {
  id: number
  name: string
  category: Exclude<Category, 'All'>
  cuisine: string
  area: string
  distance: string
  rating: number
  price: string
  description: string
  architecture: string
  image: string
  gallery?: string[]
  emoji: string
  popular?: boolean
  address: string
  hours: string
  phone: string
  menu: MenuSection[]
  directions: string
}

type Booking = {
  id: string
  placeId: number
  placeName: string
  image: string
  date: string
  time: string
  guests: number
  createdAt: string
  paymentMethod: 'venue' | 'online'
  paymentStatus: 'pay_at_venue' | 'paid' | 'demo_paid' | 'refunded'
  depositAmount: number
  serverBookingId?: string
  status?: 'awaiting_venue' | 'confirmed' | 'declined'
}

type User = {
  identifier: string
  type: 'email' | 'phone'
  password: string
}

const placeData: Place[] = [
  {
    id: 1,
    name: 'Roast & Reverie',
    category: 'Cafe',
    cuisine: 'Coffee · Desserts · Brunch',
    area: 'Jubilee Hills',
    distance: '1.4 km',
    rating: 4.8,
    price: '₹₹',
    description: 'A calm, sunlit café with handcrafted coffee and all-day brunch.',
    architecture: 'Warm timber interiors, large arched windows, and plant-strewn nooks for relaxed mornings.',
    image: 'https://images.unsplash.com/photo-1495474472287-4d8c1a0dca34?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1494173853739-9b7f3f202ebf?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1511920170033-4ea41df3d3e5?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1491933385238-c7d12f5f2396?auto=format&fit=crop&w=900&q=80',
    ],
    emoji: '☕',
    popular: true,
    address: '11 Coffee Lane, Jubilee Hills',
    hours: '7:30 AM – 10:30 PM',
    phone: '+91 98765 43210',
    menu: [
      {
        title: 'Breakfast & Brunch',
        items: [
          { name: 'Flat White', description: 'Smooth espresso with steamed milk.', price: '₹220' },
          { name: 'Avocado Toast', description: 'Sourdough toast with smashed avocado, lemon and chilli.', price: '₹320' },
          { name: 'Ricotta Pancakes', description: 'Light pancakes with berry compote and honey.', price: '₹380' },
        ],
      },
      {
        title: 'Sweet Treats',
        items: [
          { name: 'Chocolate Bomb', description: 'Rich dark chocolate cake with espresso glaze.', price: '₹260' },
          { name: 'Cinnamon Roll', description: 'Freshly baked roll with cream cheese icing.', price: '₹220' },
        ],
      },
    ],
    directions: 'Walk west from Jubilee Hills Checkpost, then take the first left onto Coffee Lane. The café is next to the park entrance.',
  },
  {
    id: 2,
    name: 'Saffron Courtyard',
    category: 'Restaurant',
    cuisine: 'Indian · Mughlai · Biryani',
    area: 'Banjara Hills',
    distance: '2.1 km',
    rating: 4.7,
    price: '₹₹₹',
    description: 'Classic Indian dining with warm interiors and family-friendly seating.',
    architecture: 'A jewel-toned dining room with carved wood panels, brass accents, and elegant lantern lighting.',
    image: 'https://images.unsplash.com/photo-1551218808-94e220e084d2?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1499955085172-a104c9463ece?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1540206395-68808572332f?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1491933385238-c7d12f5f2396?auto=format&fit=crop&w=900&q=80',
    ],
    emoji: '🍛',
    popular: true,
    address: '17 Spice Avenue, Banjara Hills',
    hours: '12:00 PM – 11:00 PM',
    phone: '+91 91234 56789',
    menu: [
      {
        title: 'Starters',
        items: [
          { name: 'Paneer Tikka', description: 'Smoky grilled cottage cheese with spices.', price: '₹420' },
          { name: 'Mutton Seekh Kebab', description: 'Minced lamb skewers with mint chutney.', price: '₹520' },
        ],
      },
      {
        title: 'Main Course',
        items: [
          { name: 'Saffron Biryani', description: 'Fragrant chicken biryani with saffron and fried onions.', price: '₹620' },
          { name: 'Dal Makhani', description: 'Creamy lentils simmered in butter and spices.', price: '₹320' },
        ],
      },
    ],
    directions: 'Head east from Peddamma Temple, then take a right at Spice Avenue. The restaurant is on the corner with a courtyard entrance.',
  },
  {
    id: 3,
    name: 'Neon Barrel',
    category: 'Pub',
    cuisine: 'Cocktails · Continental · Live Music',
    area: 'Hitech City',
    distance: '3.5 km',
    rating: 4.6,
    price: '₹₹₹',
    description: 'A high-energy pub with signature drinks, music and late-night food.',
    architecture: 'Neon-lit interiors with polished wood, a long bar and a lively stage for live music.',
    image: 'https://images.unsplash.com/photo-1510626176961-4b5326f9018e?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1490195115506-df9d15a9ec09?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80',
    ],
    emoji: '🍸',
    address: '29 Nightfall Street, Hitech City',
    hours: '6:00 PM – 1:00 AM',
    phone: '+91 99876 54321',
    menu: [
      {
        title: 'Signature Cocktails',
        items: [
          { name: 'Midnight Mule', description: 'Vodka, ginger beer, lime and a touch of mint.', price: '₹420' },
          { name: 'Barrel Old Fashioned', description: 'Whiskey, bitters and orange zest.', price: '₹520' },
        ],
      },
      {
        title: 'Small Plates',
        items: [
          { name: 'Truffle Fries', description: 'Crispy fries with truffle oil and parmesan.', price: '₹320' },
          { name: 'Chicken Sliders', description: 'Mini sliders with spicy mayo.', price: '₹360' },
        ],
      },
    ],
    directions: 'From Hitech City metro, walk south along the main road for 7 minutes. The pub is opposite the business park entrance.',
  },
  {
    id: 4,
    name: 'The Olive Table',
    category: 'Restaurant',
    cuisine: 'Italian · Mediterranean',
    area: 'Gachibowli',
    distance: '4.0 km',
    rating: 4.5,
    price: '₹₹₹',
    description: 'Elegant dining, fresh pasta and a cosy candlelight atmosphere.',
    architecture: 'Open-plan dining with stone arches, olive wood tables and candlelit corners.',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1478145046317-39f10e56b5e9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1499955085172-a104c9463ece?auto=format&fit=crop&w=900&q=80',
    ],
    emoji: '🍝',
    address: '8 Olive Crescent, Gachibowli',
    hours: '12:00 PM – 11:00 PM',
    phone: '+91 90123 45678',
    menu: [
      {
        title: 'Appetizers',
        items: [
          { name: 'Burrata Salad', description: 'Creamy burrata with heirloom tomatoes and basil.', price: '₹480' },
          { name: 'Garlic Prawns', description: 'Prawns sautéed in garlic butter.', price: '₹520' },
        ],
      },
      {
        title: 'Pasta',
        items: [
          { name: 'Tagliatelle Carbonara', description: 'Creamy sauce with pancetta and parmesan.', price: '₹580' },
          { name: 'Mushroom Risotto', description: 'Arborio rice with wild mushrooms and truffle.', price: '₹620' },
        ],
      },
    ],
    directions: 'Take the Gachibowli flyover towards the tech park, then turn left after the boutique hotel. The restaurant is on the ground floor of the courtyard complex.',
  },
  {
    id: 5,
    name: 'Bean There',
    category: 'Cafe',
    cuisine: 'Coffee · Sandwiches · Bakery',
    area: 'Madhapur',
    distance: '2.8 km',
    rating: 4.4,
    price: '₹₹',
    description: 'A friendly neighbourhood café for quick meetings and study sessions.',
    architecture: 'Bright windows, cozy sofas and an open bakery counter with fresh pastries.',
    image: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1510741388100-8376cf7ed08e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1497137832710-6b653c2c7380?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1496200186974-7e4bb0b00f73?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80',
    ],
    emoji: '🥐',
    address: '6 Brew Street, Madhapur',
    hours: '8:00 AM – 9:00 PM',
    phone: '+91 97654 32109',
    menu: [
      {
        title: 'Coffee Bar',
        items: [
          { name: 'Cappuccino', description: 'Classic espresso with frothed milk.', price: '₹190' },
          { name: 'Cold Brew', description: 'Slow-steeped cold coffee for a smooth finish.', price: '₹210' },
        ],
      },
      {
        title: 'Bakery',
        items: [
          { name: 'Blueberry Muffin', description: 'Freshly baked with cinnamon crumble.', price: '₹170' },
          { name: 'Ham & Cheese Croissant', description: 'Flaky pastry with savory filling.', price: '₹240' },
        ],
      },
    ],
    directions: 'From Madhapur signal, walk past the grocery store and turn into Brew Street. The café is next to the co-working space.',
  },
  {
    id: 6,
    name: 'Amber Room',
    category: 'Pub',
    cuisine: 'Craft Beer · Asian · DJ Nights',
    area: 'Kondapur',
    distance: '5.2 km',
    rating: 4.3,
    price: '₹₹₹',
    description: 'Craft drinks, upbeat music and a modern indoor-outdoor setting.',
    architecture: 'Contemporary glass facade with warm amber lighting and an outdoor terrace.',
    image: 'https://images.unsplash.com/photo-1490195115506-df9d15a9ec09?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1493558103817-58b2924bce98?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1497005367839-69fd28740d26?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=80',
    ],
    emoji: '🍺',
    address: '41 Amber Plaza, Kondapur',
    hours: '7:00 PM – 2:00 AM',
    phone: '+91 98456 12345',
    menu: [
      {
        title: 'Beer & Bar',
        items: [
          { name: 'Craft Lager', description: 'Local lager brewed in-house.', price: '₹260' },
          { name: 'Signature Sake-tini', description: 'Asian-inspired sake cocktail.', price: '₹520' },
        ],
      },
      {
        title: 'Bites',
        items: [
          { name: 'Asian Wings', description: 'Crispy wings with soy glaze.', price: '₹380' },
          { name: 'Bao Sliders', description: 'Steamed buns with hoisin pork.', price: '₹420' },
        ],
      },
    ],
    directions: 'Drive south from Kondapur Outer Ring Road. The Amber Room sits on the first level of the plaza next to the boutique cinema.',
  },
]

const venueImages = [
  '/images/venues/roast-reverie.png',
  '/images/venues/saffron-courtyard.png',
  '/images/venues/neon-barrel.png',
  '/images/venues/olive-table.png',
  '/images/venues/bean-there.png',
  '/images/venues/amber-room.png',
]

// Keep venue photography local so cards still render without access to external
// image hosts. The additional local venues also provide a resilient gallery.
const places: Place[] = placeData.map((place, index) => ({
  ...place,
  image: venueImages[index],
  gallery: [
    venueImages[index],
    venueImages[(index + 1) % venueImages.length],
    venueImages[(index + 3) % venueImages.length],
  ],
}))

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userIdentifier, setUserIdentifier] = useState('')
  const [category, setCategory] = useState<Category>('All')
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [showSplash, setShowSplash] = useState(true)
  const [splashLeaving, setSplashLeaving] = useState(false)
  const [splashLoading, setSplashLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Place | null>(null)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [bookingsOpen, setBookingsOpen] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [favorites, setFavorites] = useState<number[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])

  useEffect(() => {
    const storedUser = getActiveUser()
    if (storedUser) {
      setUserIdentifier(storedUser)
      setIsLoggedIn(true)
      setFavorites(JSON.parse(localStorage.getItem(`hearth-favorites:${storedUser}`) ?? '[]'))
      setBookings(JSON.parse(localStorage.getItem(`hearth-bookings:${storedUser}`) ?? '[]'))
    }
  }, [])

  useEffect(() => {
    if (!userIdentifier) return
    localStorage.setItem(`hearth-favorites:${userIdentifier}`, JSON.stringify(favorites))
  }, [favorites, userIdentifier])

  useEffect(() => {
    if (!userIdentifier) return
    localStorage.setItem(`hearth-bookings:${userIdentifier}`, JSON.stringify(bookings))
  }, [bookings, userIdentifier])

  useEffect(() => {
    if (!showSplash || splashLeaving) return
    const timeout = window.setTimeout(() => dismissSplash(), 2800)
    return () => window.clearTimeout(timeout)
  }, [showSplash, splashLeaving])

  async function dismissSplash() {
    if (splashLeaving) return
    setSplashLoading(true)
    setSplashLeaving(true)
    await new Promise((resolve) => window.setTimeout(resolve, 360))
    setShowSplash(false)
    setSplashLoading(false)
  }

  function signOut() {
    authSignOut()
    setUserIdentifier('')
    setIsLoggedIn(false)
    setLogoutConfirmOpen(false)
  }

  function handleLogout() {
    setMenuOpen(false)
    setLogoutConfirmOpen(true)
  }

  const filtered = useMemo(() => {
    if (!selectedCategory) {
      return []
    }

    const text = query.trim().toLowerCase()
    return places.filter((place) => {
      const categoryMatch = selectedCategory === 'All' || place.category === selectedCategory
      const textMatch =
        !text ||
        [place.name, place.cuisine, place.area, place.category]
          .join(' ')
          .toLowerCase()
          .includes(text)
      return categoryMatch && textMatch
    })
  }, [selectedCategory, query])

  function chooseCategory(next: Category) {
    setCategory(next)
    setSelectedCategory(next)
    setQuery('')
    document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' })
  }

  function closeDetail() {
    setSelected(null)
    setTimeout(() => {
      document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' })
    }, 0)
  }

  function openBooking(place: Place) {
    setSelected(place)
    setConfirmed(false)
    setBookingOpen(true)
  }

  function saveBooking(details: Pick<Booking, 'date' | 'time' | 'guests' | 'paymentMethod' | 'paymentStatus' | 'depositAmount' | 'serverBookingId' | 'status'>) {
    if (!selected) return
    setBookings((current) => [{
      id: `${Date.now()}-${selected.id}`,
      placeId: selected.id,
      placeName: selected.name,
      image: selected.image,
      createdAt: new Date().toISOString(),
      ...details,
    }, ...current])
    setConfirmed(true)
  }

  async function openBookings() {
    setBookingsOpen(true)
    setMenuOpen(false)
    const refreshed = await Promise.all(bookings.map(async (booking) => {
      if (!booking.serverBookingId) return booking
      try {
        const response = await fetch(`/api/bookings/${booking.serverBookingId}/status`)
        const result = await response.json()
        return response.ok ? { ...booking, status: result.status, paymentStatus: result.paymentStatus } : booking
      } catch {
        return booking
      }
    }))
    setBookings(refreshed)
  }

  if (!isLoggedIn) {
    if (showSplash) {
      return (
        <main className={`landing-splash${splashLeaving ? ' splash-exit' : ''}`}>
          <div className="splash-glow" />
          <div className="splash-card">
            <div className="splash-logo">
              <span className="brand-mark"><img src="/hearth-mark.svg" alt="" /></span>
            </div>
            <h1 className="splash-title">Hearth</h1>
            <p className="splash-copy">Curated dining, warm ambience and seamless reservations.</p>
            <div className="splash-tagline">
              <span>Discover cafés</span>
              <span>Restaurants</span>
              <span>Pubs</span>
            </div>
            <button className="primary-wide splash-button splash-button-animated" onClick={dismissSplash} disabled={splashLoading}>
              {splashLoading ? 'Loading…' : 'Enter Hearth'}
            </button>
          </div>
        </main>
      )
    }

    return <LoginPage onLogin={(identifier) => {
      setUserIdentifier(identifier)
      setFavorites(JSON.parse(localStorage.getItem(`hearth-favorites:${identifier}`) ?? '[]'))
      setBookings(JSON.parse(localStorage.getItem(`hearth-bookings:${identifier}`) ?? '[]'))
      setIsLoggedIn(true)
    }} authenticate={authenticateUser} />
  }

  return (
    <div className="app-shell">
      <header className="header">
        <button className="brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <span className="brand-mark"><img src="/hearth-mark.svg" alt="" /></span>
          <span>Hearth</span>
        </button>

        <nav className={`nav ${menuOpen ? 'nav-open' : ''}`}>
          <button onClick={() => { setAssistantOpen(true); setMenuOpen(false) }}><Bot size={18}/> Assistant</button>
          <button onClick={openBookings}><CalendarDays size={18}/> My bookings</button>
          <button onClick={handleLogout}><LogIn size={18}/> Logout</button>
        </nav>

        <button className="mobile-menu" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main>
        {selected && !bookingOpen ? (
          <div className="detail-page animate-detail">
            <button className="back-link detail-back" onClick={closeDetail}><ArrowLeft size={17}/> Back to places</button>
            <div className="detail-cover" style={{ backgroundImage: `url(${selected.image})` }}>
              <div className="detail-cover-content">
                <span className="category-label">{selected.category}</span>
                <h2>{selected.name}</h2>
                <p>{selected.cuisine}</p>
              </div>
            </div>
            <div className="detail-main">
              <div className="detail-summary">
                <div className="detail-pane">
                  <h3>About</h3>
                  <p>{selected.description}</p>
                  <p><strong>Architecture:</strong> {selected.architecture}</p>
                  <div className="detail-stats">
                    <span><Star size={16} fill="currentColor"/> {selected.rating}</span>
                    <span><MapPin size={16}/> {selected.address}</span>
                    <span>{selected.hours}</span>
                  </div>
                </div>
                <div className="detail-pane">
                  <h3>Quick info</h3>
                  <ul>
                    <li><strong>Area:</strong> {selected.area}</li>
                    <li><strong>Price:</strong> {selected.price}</li>
                    <li><strong>Phone:</strong> {selected.phone}</li>
                  </ul>
                  <button className="primary-wide" onClick={() => openBooking(selected)}>Book a table</button>
                </div>
              </div>

              <div className="detail-sections">
                <section className="detail-section">
                  <div className="section-header"><h3>Architecture & views</h3></div>
                  <p>{selected.architecture}</p>
                  <div className="gallery-grid">
                    {selected.gallery?.map((src, index) => (
                      <a key={src} className="gallery-card" href={src} target="_blank" rel="noreferrer">
                        <img src={src} alt={`${selected.name} view ${index + 1}`} />
                      </a>
                    ))}
                  </div>
                </section>

                <section className="detail-section">
                  <div className="section-header"><h3>Menu highlights</h3></div>
                  {selected.menu.map((section) => (
                    <div key={section.title} className="menu-section">
                      <h4>{section.title}</h4>
                      {section.items.map((item) => (
                        <div key={item.name} className="menu-item">
                          <div>
                            <strong>{item.name}</strong>
                            <p>{item.description}</p>
                          </div>
                          <span>{item.price}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </section>

                <section className="detail-section">
                  <div className="section-header"><h3>Directions</h3></div>
                  <p>{selected.directions}</p>
                  <a className="map-link" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.address)}&travelmode=driving`} target="_blank" rel="noreferrer">Open directions in Google Maps</a>
                </section>
              </div>
            </div>
          </div>
        ) : (
          <>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow"><MapPin size={16}/> Discover · Reserve · Enjoy</div>
                <h1>Find your next <span>favorite table.</span></h1>
                <p>Explore beautiful venues, view real images and architecture, then reserve your perfect table instantly.</p>

                <div className="search-box">
                  <Search size={21}/>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search places, cuisines or areas"
                  />
                  <button onClick={() => {
                    setSelectedCategory('All')
                    setCategory('All')
                    setTimeout(() => document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' }), 0)
                  }}>Explore</button>
                </div>

                <button className="location"><MapPin size={17}/> Hyderabad <span>Change location</span></button>

                <div className="hero-highlights">
                  <div className="hero-highcard">
                    <h4>Stylish Cafés</h4>
                    <p>Cozy corners for slow mornings and meetups.</p>
                  </div>
                  <div className="hero-highcard">
                    <h4>Fine Dining</h4>
                    <p>Warm decor, curated menus and elegant evenings.</p>
                  </div>
                  <div className="hero-highcard">
                    <h4>Vibrant Pubs</h4>
                    <p>Nightlife, craft drinks and buzzing atmospheres.</p>
                  </div>
                </div>
              </div>

              <div className="hero-visual">
                <div className="hero-image hero-image-large" style={{ backgroundImage: `url('${venueImages[1]}')` }} />
                <div className="hero-image-row">
                  <div className="hero-image small" style={{ backgroundImage: `url('${venueImages[0]}')` }} />
                  <div className="hero-image small" style={{ backgroundImage: `url('${venueImages[2]}')` }} />
                </div>
              </div>
            </section>

            {!selectedCategory ? (
              <section className="category-grid" aria-label="Categories">
                <CategoryCard title="Cafes" subtitle="Slow mornings, warm cups" icon={<Coffee />} tone="cafe" onClick={() => chooseCategory('Cafe')} />
                <CategoryCard title="Restaurants" subtitle="From comfort food to fine dining" icon={<UtensilsCrossed />} tone="restaurant" onClick={() => chooseCategory('Restaurant')} />
                <CategoryCard title="Pubs" subtitle="Music, mood and late-night bites" icon={<GlassWater />} tone="pub" onClick={() => chooseCategory('Pub')} />
              </section>
            ) : (
              <section className="category-page" id="discover">
                <div className="category-header">
                  <button className="back-link" onClick={() => { setSelectedCategory(null); setQuery('') }}>
                    <ArrowLeft size={17}/> Back to categories
                  </button>
                  <div>
                    <span className="mini-label">{selectedCategory === 'All' ? 'Discover' : selectedCategory}</span>
                    <h2>{selectedCategory === 'All' ? 'Places for every mood' : selectedCategory === 'Cafe' ? 'Best Cafés' : selectedCategory === 'Restaurant' ? 'Top Restaurants' : 'Lively Pubs'}</h2>
                    <p>Explore {selectedCategory === 'All' ? 'curated dining across Hyderabad' : `the best ${selectedCategory.toLowerCase()} in Hyderabad`} with menus, ambience and useful details.</p>
                  </div>
                </div>

                <div className="places-grid">
                  {filtered.map((place) => (
                    <article className="place-card" key={place.id}>
                      <div className="place-image" style={{ backgroundImage: `url(${place.image})` }} onClick={() => setSelected(place)}>
                        <div className="place-image-overlay" />
                        <span className="place-emoji">{place.emoji}</span>
                        {place.popular && <span className="popular"><Flame size={14}/> Popular</span>}
                        <button
                          className={`heart ${favorites.includes(place.id) ? 'saved' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setFavorites((current) => current.includes(place.id) ? current.filter((id) => id !== place.id) : [...current, place.id])
                          }}
                          aria-label="Save place"
                        ><Heart size={19} fill={favorites.includes(place.id) ? 'currentColor' : 'none'} /></button>
                      </div>
                      <div className="place-body">
                        <div className="place-title-row">
                          <div>
                            <span className="category-label">{place.category}</span>
                            <h3>{place.name}</h3>
                          </div>
                          <span className="rating"><Star size={14} fill="currentColor"/> {place.rating}</span>
                        </div>
                        <p>{place.cuisine}</p>
                        <div className="meta"><span><MapPin size={14}/> {place.area}</span><span>{place.distance}</span><span>{place.price}</span></div>
                        <button className="book-button" onClick={() => openBooking(place)}>Reserve a table <ChevronRight size={18}/></button>
                      </div>
                    </article>
                  ))}
                </div>

                {filtered.length === 0 && (
                  <div className="empty-state">
                    <Search size={34}/>
                    <h3>No places found</h3>
                    <p>Try another cuisine, area or category.</p>
                    <button onClick={() => setQuery('')}>Clear search</button>
                  </div>
                )}
              </section>
            )}

            <section className="ai-banner">
              <div className="ai-icon"><Bot size={30}/></div>
              <div>
                <span className="mini-label">Hearth Assistant</span>
                <h2>Not sure where to go?</h2>
                <p>Tell us your mood, budget and occasion. We will suggest the best match.</p>
              </div>
              <button onClick={() => setAssistantOpen(true)}>Ask Assistant <Sparkles size={17}/></button>
            </section>
          </>
        )}
      </main>

      <div className="welcome-strip">Signed in as <strong>{userIdentifier}</strong></div>

      <footer>
        <div className="brand footer-brand"><span className="brand-mark"><img src="/hearth-mark.svg" alt="" /></span><span>Hearth</span></div>
        <p>Find your perfect table.</p>
        <span>Built for Hyderabad food lovers.</span>
      </footer>

      {bookingOpen && selected && (
        <Modal onClose={() => setBookingOpen(false)}>
          {!confirmed ? (
            <BookingForm place={selected} onConfirm={saveBooking} />
          ) : (
            <div className="confirmation">
              <div className="success-icon"><Check size={34}/></div>
              <span className="mini-label">Reservation confirmed</span>
              <h2>Request sent to the venue</h2>
              <p><strong>{selected.name}</strong> has received your booking request. Check My bookings for the table confirmation.</p>
              <button className="primary-wide" onClick={() => setBookingOpen(false)}>Done</button>
            </div>
          )}
        </Modal>
      )}

      {assistantOpen && (
        <Modal onClose={() => setAssistantOpen(false)}>
          <div className="assistant-head"><div className="ai-icon"><Bot size={26}/></div><div><span className="mini-label">Hearth Assistant</span><h2>What are you in the mood for?</h2></div></div>
          <div className="assistant-options">
            {[
              { label: 'A quiet coffee date', category: 'Cafe' as Category, query: '' },
              { label: 'Family dinner under ₹2000', category: 'Restaurant' as Category, query: '' },
              { label: 'A lively pub with music', category: 'Pub' as Category, query: '' },
              { label: 'Italian dinner nearby', category: 'Restaurant' as Category, query: 'Italian' },
            ].map((option) => (
              <button key={option.label} onClick={() => {
                setSelectedCategory(option.category)
                setCategory(option.category)
                setQuery(option.query)
                setAssistantOpen(false)
                setTimeout(() => document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' }), 100)
              }}>{option.label}<ChevronRight size={17}/></button>
            ))}
          </div>
        </Modal>
      )}

      {bookingsOpen && (
        <Modal onClose={() => setBookingsOpen(false)}>
          <span className="mini-label">Your reservations</span>
          <h2 className="modal-title">My bookings</h2>
          {bookings.length === 0 ? (
            <div className="empty-bookings"><CalendarDays size={35}/><h3>No upcoming bookings</h3><p>Your confirmed reservations will appear here.</p></div>
          ) : (
            <div className="booking-list">
              {bookings.map((booking) => (
                <article className="booking-item" key={booking.id}>
                  <img src={booking.image} alt="" />
                  <div><strong>{booking.placeName}</strong><span>{booking.date} at {booking.time}</span><span>{booking.guests} {booking.guests === 1 ? 'guest' : 'guests'} · {booking.paymentStatus === 'refunded' ? `₹${booking.depositAmount / 100} refund initiated` : booking.paymentStatus === 'paid' ? `₹${booking.depositAmount / 100} booking payment completed` : booking.paymentStatus === 'demo_paid' ? 'Demo payment completed · no real charge' : 'Pay at venue'}</span><span className={`booking-status ${booking.status ?? 'awaiting_venue'}`}>{booking.status === 'confirmed' ? 'Table confirmed' : booking.status === 'declined' ? (booking.paymentStatus === 'refunded' ? 'Venue declined · payment refunded' : 'Venue declined') : 'Awaiting venue confirmation'}</span></div>
                  <button onClick={() => setBookings((current) => current.filter((item) => item.id !== booking.id))}>Cancel</button>
                </article>
              ))}
            </div>
          )}
          <button className="primary-wide" onClick={() => { setBookingsOpen(false); document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' }) }}>Explore places</button>
        </Modal>
      )}

      {logoutConfirmOpen && (
        <Modal onClose={() => setLogoutConfirmOpen(false)}>
          <span className="mini-label">Confirm logout</span>
          <h2 className="modal-title">Sign out of Hearth?</h2>
          <p>Are you sure you want to log out? You’ll need to sign in again to continue browsing.</p>
          <div className="modal-actions">
            <button className="secondary-wide" onClick={() => setLogoutConfirmOpen(false)}>Cancel</button>
            <button className="primary-wide" onClick={signOut}>Log out</button>
          </div>
        </Modal>
      )}
    </div>
  )
}


function LoginPage({ onLogin, authenticate }: { onLogin: (identifier: string) => void; authenticate: (identifier: string, password: string, isSignUp: boolean) => Promise<{ success: boolean; email?: string; error?: string }> }) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [useOtp, setUseOtp] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpMessage, setOtpMessage] = useState('')
  const [error, setError] = useState('')

  const normalizedIdentifier = normalizeIdentifier(identifier)
  const isPhone = isValidPhone(identifier)

  async function sendOtp() {
    const result = await requestOtp(identifier)
    if (!result.success) {
      setError(result.error ?? 'Unable to send OTP. Please try again.')
      return
    }

    setOtpMessage(result.message)
    setOtpSent(true)
    setError('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (useOtp) {
      if (!otpSent) {
        await sendOtp()
        return
      }

      const result = await verifyOtp(identifier, otp)
      if (!result.success) {
        setError(result.error ?? 'Incorrect OTP. Please try again.')
        return
      }

      onLogin(result.identifier)
      return
    }

    const result = await authenticate(identifier, password, isSignUp)
    if (!result.success) {
      setError(result.error ?? 'Unable to complete login. Please try again.')
      return
    }

    onLogin(result.email ?? normalizedIdentifier)
  }

  return (
    <main className="login-page">
      <section className="login-showcase">
        <button className="brand login-brand">
          <span className="brand-mark"><img src="/hearth-mark.svg" alt="" /></span>
          <span>Hearth</span>
        </button>
        <div className="login-copy">
          <span className="login-kicker"><Sparkles size={16}/> Hyderabad dining, made simple</span>
          <h1>Your perfect table is waiting.</h1>
          <p>Discover memorable cafés, restaurants and pubs, then reserve in just a few taps.</p>
          <div className="login-benefits">
            <span><Check size={18}/> Curated places</span>
            <span><Check size={18}/> Quick table booking</span>
            <span><Check size={18}/> Personal recommendations</span>
          </div>
        </div>
        <div className="login-orbit orbit-one">☕</div>
        <div className="login-orbit orbit-two">🍽️</div>
        <div className="login-orbit orbit-three">🍸</div>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <span className="mini-label">Welcome to Hearth</span>
          <h2>{isSignUp ? 'Create your account' : 'Welcome back'}</h2>
          <p>{isSignUp ? 'Create your account with email or phone.' : 'Sign in with email or phone to continue.'}</p>

          <label className="login-field">
            <span>Email address or phone number</span>
            <div><Mail size={19}/><input type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="you@example.com or 9876543210" autoComplete="username" required /></div>
          </label>

          {!useOtp && (
            <label className="login-field">
              <span>Password</span>
              <div><LockKeyhole size={19}/><input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 characters" autoComplete={isSignUp ? 'new-password' : 'current-password'} required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Show or hide password">{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
            </label>
          )}

          {useOtp && (
            <label className="login-field">
              <span>One-time passcode</span>
              <div><LockKeyhole size={19}/><input type="text" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter OTP" autoComplete="one-time-code" required /></div>
            </label>
          )}

          {!isSignUp && (
            <div className="login-options">
              <label><input type="checkbox"/> Remember me</label>
              <button type="button" onClick={() => { setUseOtp((value) => !value); setError(''); setOtp(''); setOtpSent(false); setOtpMessage('') }}>
                {useOtp ? 'Use password instead' : 'Use OTP via phone'}
              </button>
            </div>
          )}

          {otpMessage && <p className="otp-info">{otpMessage}</p>}
          {error && <p className="login-error">{error}</p>}

          <button className="login-submit" type="submit">
            {useOtp ? (otpSent ? 'Verify OTP' : 'Request OTP') : isSignUp ? 'Create account' : 'Sign in'} <ChevronRight size={19}/>
          </button>

          <div className="login-divider"><span>or</span></div>
          <button className="demo-login" type="button" onClick={() => onLogin('guest@hearth.app')}>Continue as guest</button>

          <p className="login-switch">{isSignUp ? 'Already have an account?' : 'New to Hearth?'} <button type="button" onClick={() => { setIsSignUp((value) => !value); setError('') }}>{isSignUp ? 'Sign in' : 'Create account'}</button></p>
        </form>
      </section>
    </main>
  )
}

function CategoryCard({ title, subtitle, icon, tone, onClick }: { title: string; subtitle: string; icon: React.ReactNode; tone: string; onClick: () => void }) {
  return <button className={`category-card ${tone}`} onClick={onClick}><div className="category-icon">{icon}</div><div><h2>{title}</h2><p>{subtitle}</p></div><ChevronRight className="category-arrow"/></button>
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={(e) => e.stopPropagation()}><button className="modal-close" onClick={onClose}><X size={20}/></button>{children}</div></div>
}

function loadRazorpay() {
  if ((window as any).Razorpay) return Promise.resolve(true)
  return new Promise<boolean>((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

async function readApiResponse(response: Response) {
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    throw new Error('The booking server is not running. Restart the app with npm run dev and try again.')
  }
  return await response.json()
}

function BookingForm({ place, onConfirm }: { place: Place; onConfirm: (details: Pick<Booking, 'date' | 'time' | 'guests' | 'paymentMethod' | 'paymentStatus' | 'depositAmount' | 'serverBookingId' | 'status'>) => void }) {
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [time, setTime] = useState('19:30')
  const [guests, setGuests] = useState('2')
  const [paymentMethod, setPaymentMethod] = useState<'venue' | 'online'>('venue')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const bookingDetails = { placeId: place.id, placeName: place.name, ownerPhone: place.phone, date, time, guests: Number.parseInt(guests, 10), customer: getActiveUser() }

  async function submitBooking(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      if (paymentMethod === 'venue') {
        const response = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bookingDetails) })
        const result = await readApiResponse(response)
        if (!response.ok) throw new Error(result.error || 'Unable to send the booking request.')
        onConfirm({ date, time, guests: bookingDetails.guests, paymentMethod: 'venue', paymentStatus: 'pay_at_venue', depositAmount: 0, serverBookingId: result.booking.id, status: result.booking.status })
        return
      }

      const orderResponse = await fetch('/api/payments/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bookingDetails) })
      const order = await readApiResponse(orderResponse)
      if (!orderResponse.ok) throw new Error(order.error || 'Unable to start payment.')

      if (order.demo) {
        const approved = window.confirm('DEMO PAYMENT\n\nSimulate a successful ₹250 payment? No real money will be charged.')
        if (!approved) throw new Error('Demo payment was cancelled. Your booking was not sent.')
        const demoResponse = await fetch('/api/payments/demo-complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: order.bookingId }) })
        const completed = await readApiResponse(demoResponse)
        if (!demoResponse.ok) throw new Error(completed.error || 'Unable to complete demo payment.')
        onConfirm({ date, time, guests: bookingDetails.guests, paymentMethod: 'online', paymentStatus: 'demo_paid', depositAmount: order.amount, serverBookingId: completed.booking.id, status: completed.booking.status })
        return
      }

      const loaded = await loadRazorpay()
      if (!loaded) throw new Error('Unable to load the secure payment window.')

      await new Promise<void>((resolve, reject) => {
        const checkout = new (window as any).Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'Hearth',
          description: `Booking deposit for ${place.name}`,
          order_id: order.orderId,
          theme: { color: '#e85d3f' },
          modal: { ondismiss: () => reject(new Error('Payment was cancelled. Your booking was not confirmed.')) },
          handler: async (payment: Record<string, string>) => {
            try {
              const verifyResponse = await fetch('/api/payments/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: order.bookingId, ...payment }) })
              const verified = await readApiResponse(verifyResponse)
              if (!verifyResponse.ok || !verified.success) throw new Error(verified.error || 'Payment verification failed.')
              onConfirm({ date, time, guests: bookingDetails.guests, paymentMethod: 'online', paymentStatus: 'paid', depositAmount: order.amount, serverBookingId: verified.booking.id, status: verified.booking.status })
              resolve()
            } catch (verificationError) {
              reject(verificationError)
            }
          },
        })
        checkout.on('payment.failed', () => reject(new Error('Payment failed. Please try the secure payment again.')))
        checkout.open()
      })
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to complete booking.')
    } finally {
      setSubmitting(false)
    }
  }

  return <form onSubmit={submitBooking}>
    <span className="mini-label">Reserve your table</span>
    <h2 className="modal-title">{place.name}</h2>
    <p className="detail-copy">Choose your preferred date, time and number of guests.</p>
    <div className="booking-overview">
      <strong>Reservation summary</strong>
      <span>{date} · {time} · {guests} guests</span>
    </div>
    <div className="form-grid">
      <label><span><CalendarDays size={16}/> Date</span><input type="date" required min={new Date().toISOString().split('T')[0]} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label><span><Clock3 size={16}/> Time</span><select value={time} onChange={(e) => setTime(e.target.value)}><option>18:30</option><option>19:30</option><option>20:30</option><option>21:30</option></select></label>
      <label className="full"><span><Users size={16}/> Guests</span><select value={guests} onChange={(e) => setGuests(e.target.value)}>{[1,2,3,4,5,6,7,8].map((n) => <option key={n}>{n} {n === 1 ? 'guest' : 'guests'}</option>)}</select></label>
    </div>
    <fieldset className="payment-options">
      <legend>Choose booking method</legend>
      <label className={paymentMethod === 'venue' ? 'selected' : ''}><input type="radio" name="payment" checked={paymentMethod === 'venue'} onChange={() => setPaymentMethod('venue')} /><span><strong>Book without online payment</strong><small>Send request now and pay at the venue</small></span></label>
      <label className={paymentMethod === 'online' ? 'selected' : ''}><input type="radio" name="payment" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} /><span><strong>Pay ₹250 online</strong><small>Secure booking payment through Razorpay</small></span></label>
    </fieldset>
    {paymentMethod === 'online' && <div className="payment-methods" aria-label="Accepted payment methods">
      <span><Smartphone size={18}/><strong>UPI</strong><small>GPay, PhonePe & more</small></span>
      <span><CreditCard size={18}/><strong>Cards</strong><small>Credit or debit</small></span>
      <span><Landmark size={18}/><strong>Net banking</strong><small>Supported banks</small></span>
    </div>}
    <div className="booking-summary"><span>{paymentMethod === 'online' ? 'Pay now' : 'Online payment'}</span><strong>{paymentMethod === 'online' ? '₹250' : 'Not required'}</strong></div>
    {error && <p className="login-error" role="alert">{error}</p>}
    <button className="primary-wide" type="submit" disabled={submitting}>{submitting ? 'Processing…' : paymentMethod === 'online' ? 'Pay ₹250 & send request' : 'Send booking request'}</button>
    <p className="payment-note">The request is sent to the venue owner. Online bookings are sent after payment verification; no-payment bookings are sent immediately.</p>
  </form>
}

export default App
