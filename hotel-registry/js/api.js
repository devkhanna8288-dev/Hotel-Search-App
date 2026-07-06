/**
 * api.js
 * Thin wrapper around the Demo Hotels API.
 *
 * NOTE ON THE API SHAPE:
 * The live endpoint (https://demohotelsapi.pythonanywhere.com/hotels/) always
 * returns the FULL set of hotels in one response — it ignores query-string
 * params such as ?location=, ?limit=, ?min_price=, etc. So this app fetches
 * the full list once, caches it in memory, and does all searching, filtering,
 * sorting and pagination on the client (see app.js).
 */

const HotelAPI = (() => {
  const BASE_URL = "https://demohotelsapi.pythonanywhere.com";
  const HOTELS_ENDPOINT = `${BASE_URL}/hotels/`;

  let cache = null; // holds the hotel array once fetched

  /**
   * Fetch all hotels from the API (or return the cached copy).
   * @param {boolean} force - bypass the cache and re-fetch.
   * @returns {Promise<Array>} array of hotel objects
   */
  async function getAllHotels(force = false) {
    if (cache && !force) return cache;

    const response = await fetch(HOTELS_ENDPOINT);
    if (!response.ok) {
      throw new Error(`Registry request failed (HTTP ${response.status})`);
    }

    const payload = await response.json();
    if (!payload || !Array.isArray(payload.data)) {
      throw new Error("Unexpected response shape from the registry API.");
    }

    // Normalise price to a number up front so the rest of the app never
    // has to worry about the API returning it as a string.
    cache = payload.data.map((hotel) => ({
      ...hotel,
      price: Number(hotel.price) || 0,
    }));

    return cache;
  }

  return { getAllHotels };
})();
