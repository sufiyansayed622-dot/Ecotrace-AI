// EcoTrace — emission factors (kg CO2e) from public datasets:
// UK DEFRA 2023, EPA, Our World in Data. Approximate but defensible for a coaching tool.
window.ECO = {
  // Reference annual footprints (tonnes CO2e / person / year)
  averages: {
    world: 4.7,
    india: 1.9,
    usa: 14.4,
    eu: 6.8,
    target_2030: 2.3, // Paris-aligned per-capita target
  },

  // Per-unit emission factors (kg CO2e)
  factors: {
    // transport (per km)
    car_petrol_km: 0.17,
    car_diesel_km: 0.16,
    car_electric_km: 0.05,
    bus_km: 0.10,
    train_km: 0.035,
    metro_km: 0.03,
    motorbike_km: 0.10,
    flight_short_trip: 250,   // per one-way short-haul flight
    flight_long_trip: 1100,   // per one-way long-haul flight

    // food (per meal)
    meal_beef: 6.0,
    meal_lamb: 5.8,
    meal_pork: 2.4,
    meal_chicken: 1.6,
    meal_fish: 1.5,
    meal_vegetarian: 0.7,
    meal_vegan: 0.5,

    // home energy
    electricity_kwh: 0.42,    // grid avg
    natural_gas_kwh: 0.20,

    // consumption (per item / per currency)
    clothing_item: 15,        // avg new garment
    online_order: 0.5,        // packaging + last-mile per parcel
  },

  // Daily "simple action" library (fallback if AI is unavailable). saving = kg CO2e.
  actionLibrary: [
    { id: 'a1', cat: 'transport', text: 'Swap one car trip for cycling or walking today', saving: 4.2, icon: '🚲' },
    { id: 'a2', cat: 'transport', text: 'Take public transport instead of driving to work', saving: 3.5, icon: '🚌' },
    { id: 'a3', cat: 'transport', text: 'Combine errands into one trip instead of several', saving: 2.1, icon: '🗺️' },
    { id: 'a4', cat: 'food', text: 'Make one meal plant-based today', saving: 5.3, icon: '🥗' },
    { id: 'a5', cat: 'food', text: 'Skip red meat for the day', saving: 4.4, icon: '🌱' },
    { id: 'a6', cat: 'food', text: 'Finish leftovers instead of cooking new — cut food waste', saving: 1.2, icon: '🍲' },
    { id: 'a7', cat: 'energy', text: 'Air-dry laundry instead of using the dryer', saving: 2.3, icon: '👕' },
    { id: 'a8', cat: 'energy', text: 'Lower heating/AC by 2°C today', saving: 1.8, icon: '🌡️' },
    { id: 'a9', cat: 'energy', text: 'Switch off and unplug idle devices tonight', saving: 0.6, icon: '🔌' },
    { id: 'a10', cat: 'shopping', text: 'Skip an impulse online order this week', saving: 3.0, icon: '📦' },
    { id: 'a11', cat: 'shopping', text: 'Repair or rewear instead of buying something new', saving: 6.0, icon: '🧵' },
    { id: 'a12', cat: 'food', text: 'Bring a reusable bottle and cup all day', saving: 0.4, icon: '♻️' },
  ],

  // Badge milestones (cumulative kg CO2 saved)
  badges: [
    { at: 5, name: 'First Steps', icon: '🌱' },
    { at: 25, name: 'Habit Forming', icon: '🌿' },
    { at: 100, name: 'Climate Ally', icon: '🌳' },
    { at: 250, name: 'Carbon Crusher', icon: '🏆' },
    { at: 500, name: 'Planet Guardian', icon: '🌍' },
  ],
};

// Allow unit tests (Node/Vitest) to import the dataset. Harmless in the browser.
if (typeof module !== 'undefined' && module.exports) module.exports = window.ECO;
