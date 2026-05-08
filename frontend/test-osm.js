const https = require('https');
const query = `[out:json];node(around:25000,12.9165,79.1325)["amenity"="recycling"];out;`;
const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;

https.get(url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => console.log(data));
});
