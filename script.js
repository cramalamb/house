const selectors = {
  form: document.querySelector('#search-form'),
  input: document.querySelector('#address-input'),
  datalist: document.querySelector('#address-options'),
  status: document.querySelector('#status'),
  result: document.querySelector('#result'),
};

const templates = {
  house: document.querySelector('#house-template'),
  notFound: document.querySelector('#not-found-template'),
  error: document.querySelector('#error-template'),
};

const state = {
  houses: [],
  index: new Map(),
};

init();

async function init() {
  setStatus('Loading property data…');
  try {
    const houses = await loadHouses();
    state.houses = houses;
    state.index = new Map(houses.map((house) => [normaliseAddress(house.address), house]));
    populateAddressOptions(houses);
    clearStatus();
    hydrateFromQuery();
  } catch (error) {
    reportError(error);
  }

  selectors.form.addEventListener('submit', (event) => {
    event.preventDefault();
    handleSearch();
  });
}

async function loadHouses() {
  const response = await fetch('data/houses.json');
  if (!response.ok) {
    throw new Error(`Failed to load property data (${response.status})`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Unexpected data shape. Expected an array of houses.');
  }
  return data;
}

function populateAddressOptions(houses) {
  const fragment = document.createDocumentFragment();
  houses
    .map((house) => house.address)
    .sort((a, b) => a.localeCompare(b))
    .forEach((address) => {
      const option = document.createElement('option');
      option.value = address;
      fragment.append(option);
    });
  selectors.datalist.replaceChildren(fragment);
}

function handleSearch() {
  const rawQuery = selectors.input.value;
  const query = normaliseAddress(rawQuery);
  if (!query) {
    setStatus('Enter an address to search.');
    selectors.result.replaceChildren();
    return;
  }

  clearStatus();

  const match = state.index.get(query);
  if (!match) {
    renderTemplate(templates.notFound.content.cloneNode(true));
    return;
  }

  renderHouse(match);
  updateUrl(match.address);
}

function renderHouse(house) {
  const node = templates.house.content.cloneNode(true);

  node.querySelector('.house-price').textContent = formatCurrency(house.price);
  node.querySelector('.house-address').textContent = house.address;
  node.querySelector('.house-market-summary').textContent = buildMarketSummary(house.market);
  node.querySelector('.house-beds').textContent = formatNumber(house.details?.bedrooms, 'bd');
  node.querySelector('.house-baths').textContent = formatNumber(house.details?.bathrooms, 'ba');
  node.querySelector('.house-sqft').textContent = formatNumber(house.details?.square_feet, 'sq ft');
  node.querySelector('.house-lot').textContent = formatLotSize(house.details?.lot_size);
  node.querySelector('.house-year').textContent = fallback(house.details?.year_built);
  node.querySelector('.house-walk').textContent = fallback(house.details?.walk_score);

  const locationSection = node.querySelector('.house-location');
  if (house.location?.map_embed && house.location?.map_link) {
    const mapFrame = locationSection.querySelector('.location-map');
    mapFrame.src = house.location.map_embed;
    const mapLink = locationSection.querySelector('.map-link');
    mapLink.href = house.location.map_link;
    locationSection.hidden = false;
  }

  const highlightsSection = node.querySelector('.house-highlights');
  if (Array.isArray(house.highlights) && house.highlights.length > 0) {
    const items = house.highlights.map((highlight) => {
      const li = document.createElement('li');
      li.textContent = highlight;
      return li;
    });
    highlightsSection.querySelector('.highlights-list').replaceChildren(...items);
    highlightsSection.hidden = false;
  }

  const marketSection = node.querySelector('.house-market');
  if (house.market) {
    const marketList = marketSection.querySelector('.market-list');
    const marketItems = [];
    if (house.market.price_change) {
      marketItems.push(buildMarketItem('30-day price change', house.market.price_change));
    }
    if (house.market.days_on_market) {
      marketItems.push(buildMarketItem('Average days on market', house.market.days_on_market));
    }
    if (house.market.comp_range) {
      marketItems.push(buildMarketItem('Comp range', house.market.comp_range));
    }
    if (marketItems.length > 0) {
      marketList.replaceChildren(...marketItems);
      marketSection.hidden = false;
    }

    const compsSection = marketSection.querySelector('.house-comps');
    if (Array.isArray(house.market.comps) && house.market.comps.length > 0) {
      const compItems = house.market.comps.map((comp) => buildCompItem(comp));
      compsSection.querySelector('.comp-list').replaceChildren(...compItems);
      compsSection.hidden = false;
      marketSection.hidden = false;
    }
  }

  const environmentSection = node.querySelector('.house-environment');
  if (house.environment) {
    environmentSection.querySelector('.house-noise').textContent = fallback(house.environment.noise);
    environmentSection.querySelector('.house-air-index').textContent = fallback(house.environment.air_quality_index);
    environmentSection.querySelector('.house-air-notes').textContent = fallback(house.environment.air_quality_category);
    environmentSection.hidden = false;
  }

  const amenitiesSection = node.querySelector('.house-amenities');
  const amenities = collectAmenities(house.nearby);
  if (amenities.length > 0) {
    const amenityItems = amenities.map((spot) => buildAmenityItem(spot));
    amenitiesSection.querySelector('.amenities-list').replaceChildren(...amenityItems);
    amenitiesSection.hidden = false;
  }

  const notesSection = node.querySelector('.house-notes');
  if (house.notes) {
    notesSection.querySelector('.house-notes-text').textContent = house.notes;
    notesSection.hidden = false;
  }

  renderTemplate(node);
}

function buildMarketSummary(market) {
  if (!market) {
    return '';
  }
  const parts = [];
  if (market.days_on_market) {
    parts.push(`On market: ${market.days_on_market}`);
  }
  if (market.price_change) {
    parts.push(`30-day trend: ${market.price_change}`);
  }
  return parts.join(' • ');
}

function buildMarketItem(label, value) {
  const li = document.createElement('li');
  const strong = document.createElement('strong');
  strong.textContent = `${label}:`;
  const span = document.createElement('span');
  span.textContent = ` ${value}`;
  li.append(strong, span);
  return li;
}

function buildCompItem(comp) {
  const li = document.createElement('li');
  const heading = document.createElement('div');
  heading.className = 'comp-heading';

  let propertyLabel;
  if (comp.link) {
    propertyLabel = document.createElement('a');
    propertyLabel.href = comp.link;
    propertyLabel.target = '_blank';
    propertyLabel.rel = 'noopener';
  } else {
    propertyLabel = document.createElement('span');
  }
  propertyLabel.textContent = comp.property || 'Comparable listing';

  const range = document.createElement('span');
  range.className = 'comp-range';
  range.textContent = comp.range || '';

  heading.append(propertyLabel, range);
  li.append(heading);

  if (comp.reason) {
    const rationale = document.createElement('p');
    rationale.className = 'comp-rationale';
    rationale.textContent = comp.reason;
    li.append(rationale);
  }

  return li;
}

function collectAmenities(nearby = {}) {
  const amenities = [];
  if (Array.isArray(nearby.coffee)) {
    amenities.push(...nearby.coffee.map((spot) => ({ ...spot, category: 'Coffee' })));
  }
  if (Array.isArray(nearby.lunch)) {
    amenities.push(...nearby.lunch.map((spot) => ({ ...spot, category: 'Lunch' })));
  }
  return amenities;
}

function buildAmenityItem(spot) {
  const li = document.createElement('li');
  const link = document.createElement('a');
  link.href = spot.link || '#';
  link.textContent = spot.name;
  if (spot.link) {
    link.target = '_blank';
    link.rel = 'noopener';
  } else {
    link.setAttribute('aria-disabled', 'true');
  }

  const meta = document.createElement('span');
  const travel = [spot.category, spot.walking_time, spot.drive_time_evening].filter(Boolean).join(' · ');
  meta.className = 'amenity-meta';
  li.append(link);
  if (travel) {
    meta.textContent = ` (${travel})`;
    li.append(meta);
  }
  return li;
}

function renderTemplate(node) {
  selectors.result.replaceChildren(node);
}

function setStatus(message) {
  selectors.status.textContent = message;
  selectors.status.hidden = !message;
}

function clearStatus() {
  setStatus('');
}

function reportError(error) {
  console.error(error);
  clearStatus();
  const node = templates.error.content.cloneNode(true);
  node.querySelector('.error-message').textContent = error.message;
  renderTemplate(node);
}

function updateUrl(address) {
  const url = new URL(window.location.href);
  url.searchParams.set('address', address);
  history.replaceState({}, '', url);
}

function hydrateFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const address = params.get('address');
  if (address && state.index.has(normaliseAddress(address))) {
    selectors.input.value = address;
    renderHouse(state.index.get(normaliseAddress(address)));
    return;
  }

  const featured = state.houses.find((house) =>
    /2541\s+waterside\s+dr\s+nw/.test(normaliseAddress(house.address))
  );
  if (featured) {
    selectors.input.value = featured.address;
    renderHouse(featured);
  }
}

function normaliseAddress(address = '') {
  return address.trim().toLowerCase();
}

function fallback(value) {
  if (value === undefined || value === null || value === '') {
    return '—';
  }
  return value;
}

function formatNumber(value, suffix = '') {
  if (value === undefined || value === null || value === '') {
    return '—';
  }
  const formatted = Number(value).toLocaleString(undefined, {
    maximumFractionDigits: suffix.includes('ba') ? 1 : 0,
  });
  return suffix ? `${formatted} ${suffix}` : formatted;
}

function formatLotSize(value) {
  if (value === undefined || value === null) {
    return '—';
  }
  if (value < 1) {
    return `${(value * 43560).toLocaleString()} sq ft`;
  }
  return `${value} ac`;
}

function formatCurrency(value) {
  if (value === undefined || value === null) {
    return '—';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}
