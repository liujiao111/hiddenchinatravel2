export type DriverProductFilter = {
  id: string;
  category: string;
  cities: readonly string[];
  departureCities?: readonly string[];
};

export function filterDriverProducts<T extends DriverProductFilter>(
  products: readonly T[],
  category: string,
  departureCity: string,
  popularIds?: readonly string[],
): T[] {
  const matchesDeparture = (product: T) => {
    const startsInCity = product.departureCities ?? product.cities;
    return !departureCity || startsInCity.includes(departureCity);
  };

  if (category === "popular" && popularIds?.length) {
    const rank = new Map(popularIds.map((id, index) => [id, index]));
    return products
      .filter(product => rank.has(product.id) && matchesDeparture(product))
      .sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  }

  return products.filter(product =>
    (category === "all" || product.category === category) && matchesDeparture(product),
  );
}
