"""Forecasts, water and fish records saved into one file, for a page that may not call other sites."""
import json, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HOURLY = dict(temp="temperature_2m", rain="precipitation", pop="precipitation_probability", wind="wind_speed_10m", gust="wind_gusts_10m",
              dir="wind_direction_10m", hpa="pressure_msl", cloud="cloud_cover", code="weather_code")


def get(url, params):
    for wait in (2, 8, 0):
        try:
            with urllib.request.urlopen(url + "?" + urllib.parse.urlencode(params, doseq=True), timeout=40) as r:
                return json.load(r)
        except OSError:
            if not wait:
                raise
            time.sleep(wait)


def weather(spots):
    j = get("https://api.open-meteo.com/v1/forecast", dict(latitude=",".join(str(s["lat"]) for s in spots), longitude=",".join(str(s["lng"]) for s in spots),
        hourly=",".join(HOURLY.values()), timeformat="unixtime", timezone="America/Sao_Paulo", past_days=2, forecast_days=8))
    tidy = lambda v: [None if x is None else round(x, 1) if isinstance(x, float) else x for x in v]
    return {s["town"]: dict(t=x["hourly"]["time"], **{k: tidy(x["hourly"][n]) for k, n in HOURLY.items()}) for s, x in zip(spots, j)}


def sea(s):
    return get("https://marine-api.open-meteo.com/v1/marine", dict(latitude=s["lat"], longitude=s["lng"], timeformat="unixtime", past_days=1, forecast_days=8,
        hourly="sea_level_height_msl,sea_surface_temperature,wave_height"))["hourly"]


def river(s):
    # The cells around too, as cellsAround() in app/lib.js: the town's own may hold only a stream
    cells = [(round(s["lat"] + a, 3), round(s["lng"] + b, 3)) for a in (-.05, 0, .05) for b in (-.05, 0, .05)]
    found = get("https://flood-api.open-meteo.com/v1/flood", dict(latitude=",".join(str(c[0]) for c in cells), longitude=",".join(str(c[1]) for c in cells),
        daily="river_discharge", past_days=8, forecast_days=10))
    d = max((x["daily"] for x in found), key=lambda d: sum(v or 0 for v in d["river_discharge"]))
    return dict(day=d["time"], flow=d["river_discharge"])


def fish(s, keys):
    q = dict(limit=0, facet="speciesKey", facetLimit=100, geoDistance=f"{s['lat']},{s['lng']},50km", taxonKey=keys)
    count = lambda j: {c["name"]: c["count"] for f in j["facets"] for c in f["counts"]}
    url = "https://api.gbif.org/v1/occurrence/search"
    return dict(all=count(get(url, q)), recent=count(get(url, dict(q, year=f"2010,{time.gmtime().tm_year}"))))


def take(spots, species):
    """(weather.json, snapshot.json). Anything that fails is left out, and the page says so."""
    keys = [f["key"] for f in species if f["native"]]
    def safe(job, *a):
        try:
            return job(*a)
        except (OSError, KeyError, ValueError) as e:
            print("::warning::left out:", a[0]["town"], type(e).__name__)
    with ThreadPoolExecutor(5) as pool:
        water = list(pool.map(lambda s: safe(sea if "mar" in s["kinds"] else river, s), spots))
        records = list(pool.map(lambda s: safe(fish, s, keys), spots))
    now = int(time.time())
    return (dict(built=now, source=["Open-Meteo", "https://open-meteo.com/"], spots=weather(spots)),
            dict(built=now, water={s["town"]: w for s, w in zip(spots, water) if w}, fish={s["town"]: f for s, f in zip(spots, records) if f}))
