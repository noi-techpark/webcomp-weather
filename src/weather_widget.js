// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import Glide from '@glidejs/glide';
import { html, LitElement } from '@polymer/lit-element';
import moment from 'moment';
import 'moment/locale/cs';
import 'moment/locale/de';
import 'moment/locale/fr';
import 'moment/locale/it';
import 'moment/locale/nl';
import 'moment/locale/ru';
import { basic_weather_request, districts_details_api_call } from './api';
import { render__carousel } from './components/carousel';
import { render__location } from './components/location';
import { API_BASE_PATH, localities_class } from './constants';
import style__carousel_card from './styles/carousel_card.css';
import style_glide_theme from './styles/glide-theme.css';
import style_glide_core from './styles/glide.css';
import main from './styles/main.css';
import style__placeholder_loading from './styles/placeholder-loading.css';
import style__towns from './styles/towns.css';
import style__typography from './styles/typography.css';
import { new_suedtirol_map } from './svg/new_map';
import { p } from './translations';
import {
  day_of,
  entries_after_day,
  entry_for_day,
  placeholder_places,
  render__placehoder,
  today_in_south_tyrol
} from './utils';

class Meteo extends LitElement {
  constructor() {
    super();
    this.language_translation = 'en';
    this.weather_data = {};
    this.base_url = API_BASE_PATH;
    this.slider = {};
    this.is_loading = true;
    this.selected_district_id = 0;
    this.forecast_days = 5;

    // binded actions
    this.render__carousel = render__carousel.bind(this);
    this.basic_weather_request = basic_weather_request.bind(this);
    this.districts_details_api_call = districts_details_api_call.bind(this);
    this.render__location = render__location.bind(this);
  }

  static get properties() {
    return {
      language_translation: { type: String },
      is_loading: { type: Boolean },
      forecast_days: { type: Number },
      selected_district_id: { type: Number }
    };
  }
 
  async firstUpdated() {
    await this.districts_details_api_call();
    await this.basic_weather_request();
    await this.requestUpdate();

    const main_slider_element = this.shadowRoot.getElementById('main_slider');
    if (!main_slider_element) {
      // no data (API error), the carousel is still a placeholder
      return;
    }
    this.slider = new Glide(main_slider_element, {
      type: 'carousel',
      animationDuration: 250
    });

    let main_map_target = this.shadowRoot.getElementById('main_map');

    let map_bozen = this.shadowRoot.getElementById('bozen');
    let map_meran = this.shadowRoot.getElementById('meran');
    let map_schlanders = this.shadowRoot.getElementById('schlanders');
    let map_brixen = this.shadowRoot.getElementById('brixen');
    let map_sterzing = this.shadowRoot.getElementById('sterzing');
    let map_bruneck = this.shadowRoot.getElementById('bruneck');
    let map_dolomiten = this.shadowRoot.getElementById('dolomiten');

    let array_districts_getted_elements = [
      map_bozen,
      map_meran,
      map_schlanders,
      map_brixen,
      map_sterzing,
      map_bruneck,
      map_dolomiten
    ];

    // Map interaction: hover (debounced) and click (immediate) select a district,
    // leaving the whole map returns to the overview slide (index 0).
    // event.currentTarget is read synchronously, it is null once dispatch is over.
    let hover_timeout = null;
    let pending_slide = null;

    const go_to_slide = (index) => {
      if (Number.isNaN(index)) return;
      // Glide ignores go() while a transition is running, remember it and apply it in run.after
      if (this.slider.disabled) {
        pending_slide = index;
        return;
      }
      pending_slide = null;
      if (this.slider.index !== index) {
        this.slider.go(`=${index}`);
      }
    };

    const schedule_slide = (index, delay) => {
      clearTimeout(hover_timeout);
      hover_timeout = setTimeout(() => go_to_slide(index), delay);
    };

    const on_district_enter = (event) => {
      schedule_slide(parseInt(event.currentTarget.getAttribute('data-district_id'), 10), 100);
    };

    const on_district_click = (event) => {
      clearTimeout(hover_timeout);
      go_to_slide(parseInt(event.currentTarget.getAttribute('data-district_id'), 10));
    };

    const on_map_leave = () => {
      schedule_slide(0, 300);
    };

    this.slider.on(['run.after'], () => {
      const index = this.slider.index;
      array_districts_getted_elements.forEach((o) => {
        o.classList.remove('weather-map-active');
        o.classList.add('weather-map-default');
      });
      if (index) {
        let target = array_districts_getted_elements[index - 1];
        target.classList.remove('weather-map-default');
        target.classList.add('weather-map-active');
      }
      this.selected_district_id = index;
      if (pending_slide !== null && pending_slide !== index) {
        // wait until Glide re-enables itself after this callback
        setTimeout(() => go_to_slide(pending_slide), 0);
      } else {
        pending_slide = null;
      }
    });

    main_map_target.addEventListener('mouseleave', on_map_leave);

    array_districts_getted_elements.forEach((o) => {
      o.addEventListener('mouseenter', on_district_enter);
      o.addEventListener('click', on_district_click);
    });
    this.slider.mount();
    if (this.selected_district_id) {
      this.slider.go(`=${this.selected_district_id}`);
    }
  }

  render() {
    const { Stationdata, Forecast, Conditions } = this.weather_data;

    const today = today_in_south_tyrol();

    /** Map and cards: the town values of today from v1/Weather (Stationdata) */
    const stations = Stationdata || [];
    let localities_today = stations.filter((s) => day_of(s) === today);
    if (!localities_today.length) {
      // no entry for today in the live bulletin, fall back to the first six towns
      localities_today = stations.slice(0, 6);
    }
    let current_forecast = this.districts_details
      ? this.districts_details.filter((o) => o.Id === this.selected_district_id)
      : [];
    const placeholder_mod = !localities_today.length;

    /**
     * Overview forecast (no district selected): the days after today from v1/Weather.
     * Before the 11:00 bulletin tomorrow is in Forecast, after it tomorrow is only in Conditions
     * (and Forecast starts the day after tomorrow). Conditions has no weather icon.
     */
    let overview_forecast = entries_after_day(Forecast, today, this.forecast_days);
    const tomorrow = moment(today).add(1, 'day').format('YYYY-MM-DD');
    const tomorrow_condition = entry_for_day(Conditions, tomorrow);
    if (!entry_for_day(overview_forecast, tomorrow) && tomorrow_condition) {
      overview_forecast = [
        {
          date: tomorrow_condition.date,
          TempMaxmax: tomorrow_condition.TempMaxmax,
          TempMinmin: tomorrow_condition.TempMinmin,
          WeatherImgurl: '' // Conditions.WeatherImgUrl is a map, not an icon
        },
        ...overview_forecast
      ].slice(0, this.forecast_days);
    }

    /** The Dolomites are not a town in Stationdata, they come from v1/Weather/District (7) */
    const dolomites = this.districts_details && this.districts_details[6];
    if (dolomites && dolomites.BezirksForecast) {
      const dolomites_today = entry_for_day(dolomites.BezirksForecast, today) || dolomites.BezirksForecast[0];
      if (dolomites_today) {
        localities_today = [
          ...localities_today,
          { ...dolomites_today, CityName: 'dolomiten', Id: 7, Maxtemp: dolomites_today.MaxTemp }
        ];
      }
    }

    return html`
      <style>
        ${style_glide_theme}
        ${style_glide_core}
        ${style__placeholder_loading}
        ${main}
        ${style__typography}
        ${style__towns}
        ${style__carousel_card}
      </style>
      <div class="meteo_widget">
        <h1>${p.weather_in_south_tyrol[this.language_translation]}</h1>
        <div class="meteo_widget__content">
          <div class="meteo_widget__map_container__responsive_manger">
            <div class="meteo_widget__map_container">
              ${new_suedtirol_map(this.language_translation)}
              ${placeholder_mod
                ? placeholder_places.map(({ Id, CityName, Maxtemp, MinTemp, WeatherCode, WeatherImgUrl }) => {
                    return this.render__location(
                      localities_class[Id],
                      CityName.split('/')[0],
                      Maxtemp,
                      MinTemp,
                      WeatherCode,
                      WeatherImgUrl,
                      placeholder_mod
                    );
                  })
                : localities_today.map(({ Id, CityName, Maxtemp, MinTemp, WeatherCode, WeatherImgUrl }) => {
                    return this.render__location(
                      localities_class[Id],
                      CityName.split('/')[0],
                      Maxtemp,
                      MinTemp,
                      WeatherCode,
                      WeatherImgUrl
                    );
                  })}
            </div>
          </div>
          ${this.render__carousel(localities_today)}
        </div>
        <div class="forecast">
          ${Forecast && this.selected_district_id === 0
            ? overview_forecast.map(({ date, WeatherImgurl, TempMinmin, TempMaxmax }) => {
                return html`
                  <div class="forecast__item">
                    <p class="forecast__item__day">${moment(date).format('dddd')}</p>
                    ${WeatherImgurl
                      ? html`<img src="${WeatherImgurl}" class="forecast__item__icon" />`
                      : html`<div class="forecast__item__icon" style="aspect-ratio: 1;"></div>`}
                    <p class="forecast__item__temp"><span>${TempMaxmax}</span> / ${TempMinmin}°C</p>
                  </div>
                `;
              })
            : [0, 1, 2, 3].slice(0, this.forecast_days).map(() => {
                if (this.selected_district_id === 0) {
                  return html`
                    <div class="forecast__item">
                      ${['forecast__date', 'forecast__icon', 'forecast__rain'].map((o) => render__placehoder(o))}
                    </div>
                  `;
                }
              })}
          ${current_forecast.length && this.selected_district_id !== 0
            ? current_forecast.map(({ BezirksForecast }) => {
                /** Forecast: the days after today from v1/Weather/District */
                let slice_of_bezirksforecast = entries_after_day(BezirksForecast, today, this.forecast_days);
                return slice_of_bezirksforecast.map(({ date, WeatherCode, WeatherImgUrl, MinTemp, MaxTemp }) => {
                  return html`
                    <div class="forecast__item">
                      <p class="forecast__item__day">${moment(date).format('dddd')}</p>
                      <img src="${WeatherImgUrl}" class="forecast__item__icon" />
                      <p class="forecast__item__temp"><span>${MaxTemp}</span> / ${MinTemp}°C</p>
                    </div>
                  `;
                });
              })
            : [0, 1, 2, 3].slice(0, this.forecast_days).map(() => {
                if (this.selected_district_id !== 0) {
                  return html`
                    <div class="forecast__item">
                      ${['forecast__date', 'forecast__icon', 'forecast__rain'].map((o) => render__placehoder(o))}
                    </div>
                  `;
                }
              })}
        </div>
      </div>
    `;
  }
}

if (!window.customElements.get('meteo-widget')) {
  window.customElements.define('meteo-widget', Meteo);
}
