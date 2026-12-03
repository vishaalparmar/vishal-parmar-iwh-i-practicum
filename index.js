require('dotenv').config();

const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const ACCESS_TOKEN = process.env.PRIVATE_APP_ACCESS_TOKEN;
const CUSTOM_OBJECT_TYPE = process.env.CUSTOM_OBJECT_TYPE;

const hubspot = axios.create({
  baseURL: 'https://api.hubapi.com',
  headers: {
    Authorization: `Bearer ${ACCESS_TOKEN}`,
    'Content-Type': 'application/json',
  },
});

const tableColumns = [
  { key: 'name', label: 'Name' },
  { key: 'mission_bio', label: 'Mission bio' },
  { key: 'launch_year', label: 'Launch year' },
];

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

app.get('/', async (req, res) => {
  const page = {
    title: 'Custom Objects | Integrating With HubSpot I Practicum',
    records: [],
    columns: tableColumns,
    configError: null,
  };

  if (!ACCESS_TOKEN || !CUSTOM_OBJECT_TYPE) {
    page.configError =
      'Missing PRIVATE_APP_ACCESS_TOKEN or CUSTOM_OBJECT_TYPE in .env';
    return res.status(500).render('homepage', page);
  }

  try {
    const { data } = await hubspot.get(`/crm/v3/objects/${CUSTOM_OBJECT_TYPE}`, {
      params: {
        limit: 100,
        properties: 'name,mission_bio,launch_year',
      },
    });

    page.records = (data.results || []).map((row) => row.properties || {});
    res.render('homepage', page);
  } catch (err) {
    console.error(err.response?.data || err);
    page.configError =
      (err.response && err.response.data && err.response.data.message) ||
      err.message;
    res.status(500).render('homepage', page);
  }
});

app.get('/update-cobj', (req, res) => {
  res.render('updates', {
    title: 'Update Custom Object Form | Integrating With HubSpot I Practicum',
    configError:
      !ACCESS_TOKEN || !CUSTOM_OBJECT_TYPE
        ? 'Missing PRIVATE_APP_ACCESS_TOKEN or CUSTOM_OBJECT_TYPE in .env'
        : null,
    values: null,
    apiError: null,
  });
});

app.post('/update-cobj', async (req, res) => {
  if (!ACCESS_TOKEN || !CUSTOM_OBJECT_TYPE) {
    return res.redirect('/');
  }

  const { name, mission_bio, launch_year } = req.body;

  try {
    await hubspot.post(`/crm/v3/objects/${CUSTOM_OBJECT_TYPE}`, {
      properties: {
        name,
        mission_bio,
        launch_year: String(launch_year),
      },
    });
    res.redirect('/');
  } catch (err) {
    console.error(err.response?.data || err);
    res.status(500).render('updates', {
      title: 'Update Custom Object Form | Integrating With HubSpot I Practicum',
      configError: null,
      values: req.body,
      apiError:
        (err.response && err.response.data && err.response.data.message) ||
        err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`listening on http://localhost:${PORT}`);
});