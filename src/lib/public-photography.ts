const image = (name: string, alt: string) => ({ image: `/images/${name}.webp`, alt });
export const photography = {
  hero: image("restaurant-hero", "Warm pendant lighting above tables in a Sri Lankan restaurant"),
  restaurant: image("dining-room", "Set tables in a contemporary Sri Lankan restaurant"),
  counter: image("counter-service", "Restaurant team member using a point-of-sale terminal during service"),
  cafe: image("cafe-service", "Barista pouring milk at a café counter"),
  hotel: image("hotel-dining", "Open-air hotel dining room overlooking a tropical courtyard"),
  kitchen: image("kitchen-service", "Chefs coordinating plates at a restaurant kitchen pass"),
  manager: image("hospitality-manager", "Hospitality manager reviewing service reports at a restaurant table"),
};
