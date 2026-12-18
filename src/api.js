// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

const BASE_PATH_WEATHER = 'https://tourism.api.opendatahub.com/v1/Weather';
const ORIGIN = 'origin=webcomp-weather';
const SOURCE = 'source=siag';

function request_language(language) {
  return language === 'en' || language === 'it' || language === 'de' ? language : 'en';
}

async function get_json(url) {
  try {
    const request = await fetch(url, {
      method: 'GET',
      headers: new Headers({
        Accept: 'application/json'
      })
    });
    if (!request.ok) {
      console.error(`meteo-widget: ${url} returned ${request.status}`);
      return undefined;
    }
    return await request.json();
  } catch (e) {
    console.error(`meteo-widget: ${url} failed`, e);
    return undefined;
  }
}

export async function basic_weather_request() {
  const language = request_language(this.language_translation);
  const response = await get_json(this.base_url + `?language=${language}&` + ORIGIN + `&` + SOURCE);
  this.weather_data = response || {};
  return this.weather_data;
}

/**
 * One request for all 7 districts (before: one request per district, which got 429 Too Many Requests
 * as soon as a few widgets were on the same page).
 * Always returns the 7 districts in Id order, the carousel slides and the map depend on it.
 */
export async function districts_details_api_call() {
  this.is_loading = true;
  const language = request_language(this.language_translation);
  const response = await get_json(`${BASE_PATH_WEATHER}/District?language=${language}&` + ORIGIN + `&` + SOURCE);
  const districts = Array.isArray(response) ? response : [];
  this.districts_details = [1, 2, 3, 4, 5, 6, 7].map(
    (id) => districts.find((d) => d && d.Id === id) || { Id: id, BezirksForecast: [] }
  );
  return this.districts_details;
}
