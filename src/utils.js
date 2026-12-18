// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { html } from '@polymer/lit-element';

export const placeholder_places = [
  {
    Id: 1,
    CityName: 'Silandro',
    WeatherCode: 'a',
    MinTemp: -7,
    Maxtemp: 2,
    WeatherImgUrl: 'https://weather.services.siag.it/api/v2/graphics/icons/imgsource/wetter/icon_1.png'
  },
  {
    Id: 2,
    CityName: 'Merano',
    WeatherCode: 'b',
    MinTemp: -6,
    Maxtemp: 5,
    WeatherImgUrl: 'https://weather.services.siag.it/api/v2/graphics/icons/imgsource/wetter/icon_1.png'
  },
  {
    Id: 3,
    CityName: 'Bolzano',
    WeatherCode: 'b',
    MinTemp: -5,
    Maxtemp: 5,
    WeatherImgUrl: 'https://weather.services.siag.it/api/v2/graphics/icons/imgsource/wetter/icon_1.png'
  },
  {
    Id: 4,
    CityName: 'Vipiteno',
    WeatherCode: 'a',
    MinTemp: -13,
    Maxtemp: -1,
    WeatherImgUrl: 'https://weather.services.siag.it/api/v2/graphics/icons/imgsource/wetter/icon_1.png'
  },
  {
    Id: 5,
    CityName: 'Bressanone',
    WeatherCode: 'b',
    MinTemp: -7,
    Maxtemp: 3,
    WeatherImgUrl: ''
  },
  {
    Id: 6,
    CityName: 'Brunico',
    WeatherCode: 'b',
    MinTemp: -15,
    Maxtemp: -1,
    WeatherImgUrl: 'https://weather.services.siag.it/api/v2/graphics/icons/imgsource/wetter/icon_1.png'
  },
  {
    Id: 7,
    CityName: 'Dolomiten',
    WeatherCode: 'b',
    MinTemp: -15,
    Maxtemp: -1,
    WeatherImgUrl: 'https://weather.services.siag.it/api/v2/graphics/icons/imgsource/wetter/icon_1.png'
  }
];
export function render__placehoder(custom_class) {
  return html`
    <div class="loader__placeholder ${custom_class}"><div class="line"></div></div>
  `;
}

export function debounce(func, wait, immediate) {
  var timeout;
  return function() {
    var context = this,
      args = arguments;
    var later = function() {
      timeout = null;
      if (!immediate) func.apply(context, args);
    };
    var callNow = immediate && !timeout;
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
    if (callNow) func.apply(context, args);
  };
}

// export function debounce(func, timeout = 300){
//   let timer;
//   return (...args) => {
//     clearTimeout(timer);
//     timer = setTimeout(() => { func.apply(this, args); }, timeout);
//   };
// }

export const city_district_assoc = {
  1: 3,
  2: 2,
  3: 1,
  4: 5,
  5: 4,
  6: 6
};

export const district_city_assoc = {
  1: 3,
  2: 2,
  3: 1,
  4: 5,
  5: 4,
  6: 6
};

/**
 * The API dates are local South Tyrol times without a timezone (e.g. 2026-12-18T11:00:00).
 * The content of v1/Weather depends on the bulletin that is live (07:30: today only,
 * 11:00: today + tomorrow, weekends: the previous day's bulletin), so entries are
 * always picked by date and never by position.
 */
export function today_in_south_tyrol() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

export function day_of(entry) {
  return entry && entry.date ? String(entry.date).slice(0, 10) : '';
}

export function entry_for_day(entries, day) {
  return (entries || []).find((e) => day_of(e) === day);
}

export function entries_after_day(entries, day, count) {
  return (entries || []).filter((e) => day_of(e) > day).slice(0, count);
}
