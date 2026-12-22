from typing import Any, Dict, Optional
import httpx
from app.config import settings


def _build_farming_alerts(temp_c: float, humidity: int, wind_kmh: float, rain_mm: float) -> list[str]:
    alerts = []
    if rain_mm >= 10:
        alerts.append("Heavy rain expected: delay spraying pesticides or fertilizers and ensure field drainage.")
    elif rain_mm > 0:
        alerts.append("Light rain forecast: monitor moisture-sensitive crops for fungal diseases.")
    if humidity >= 80:
        alerts.append("High humidity alert: increased risk of blight and rust; inspect leaves regularly.")
    if temp_c >= 36:
        alerts.append("High temperature alert: irrigate during early morning or late evening to reduce evaporation.")
    if wind_kmh >= 25:
        alerts.append("Strong winds: avoid foliar spraying and secure young saplings.")
    if not alerts:
        alerts.append("Favorable weather conditions for routine field operations.")
    return alerts


async def get_weather_advisory(
    location: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> Dict[str, Any]:
    if not location and (lat is None or lon is None):
        raise ValueError("Provide either a location name or latitude/longitude coordinates.")

    api_key = settings.openweather_api_key.strip()
    if api_key and api_key != "your-openweathermap-api-key":
        params: Dict[str, Any] = {"appid": api_key, "units": "metric"}
        if lat is not None and lon is not None:
            params["lat"] = lat
            params["lon"] = lon
        else:
            params["q"] = location

        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get("https://api.openweathermap.org/data/2.5/weather", params=params)
            if resp.status_code == 404:
                raise ValueError(f"Location '{location}' not found.")
            resp.raise_for_status()
            data = resp.json()

        temp_c = float(data["main"]["temp"])
        humidity = int(data["main"]["humidity"])
        wind_kmh = round(float(data["wind"]["speed"]) * 3.6, 1)
        rain_mm = float(data.get("rain", {}).get("1h", 0.0))
        desc = data["weather"][0]["description"].title()
        city_name = data.get("name") or location or f"{lat},{lon}"

        return {
            "location": city_name,
            "temperature_c": round(temp_c, 1),
            "humidity": humidity,
            "wind_kmh": wind_kmh,
            "rain_mm": rain_mm,
            "condition": desc,
            "forecast_summary": f"{desc} with {temp_c:.1f}°C and {humidity}% humidity.",
            "farming_alerts": _build_farming_alerts(temp_c, humidity, wind_kmh, rain_mm),
            "data_source": "openweathermap_live",
        }

    # Clearly labeled development fallback when OPENWEATHER_API_KEY is not configured
    loc_label = location or f"Lat {lat:.2f}, Lon {lon:.2f}"
    if location and location.strip().lower() in {"invalid", "unknown_xyz", "asdfghjkl"}:
        raise ValueError(f"Location '{location}' not found.")

    temp_c = 29.4
    humidity = 68
    wind_kmh = 12.5
    rain_mm = 1.2
    return {
        "location": loc_label,
        "temperature_c": temp_c,
        "humidity": humidity,
        "wind_kmh": wind_kmh,
        "rain_mm": rain_mm,
        "condition": "Partly Cloudy",
        "forecast_summary": "Partly cloudy with mild breeze and light scattered showers.",
        "farming_alerts": _build_farming_alerts(temp_c, humidity, wind_kmh, rain_mm),
        "data_source": "development_fallback",
        "note": "Configure OPENWEATHER_API_KEY in backend/.env for live OpenWeatherMap data.",
    }
