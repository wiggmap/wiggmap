"""Generate north-up satellite layers into a clean output folder.
Requires Python 3, Pillow with WebP, curl and gdalwarp (COG).
Coordinates from world/lib/locations.json. Widths approximate locally.

City crops: Contains modified Copernicus Sentinel data 2026.
https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice
True color L2A, Element 84 Earth Search, Sentinel COGs on AWS.

Regional mosaics: MODIS/Terra Corrected Reflectance (True Color).
We acknowledge the use of imagery provided by services from NASA's Global
Imagery Browse Services (GIBS), part of NASA's Earth Science Data and
Information System (ESDIS).
https://nasa-gibs.github.io/gibs-api-docs/#data-use-guidance-and-acknowledgements
"""
from io import BytesIO
from math import cos, radians
from os import environ
from pathlib import Path
from subprocess import check_call, check_output
from tempfile import TemporaryDirectory
from urllib.parse import urlencode

from PIL import Image

# lon, lat, TCI width in km, GIBS day, Copernicus granule
CITIES = {
    "kyoto": (135.75385, 35.02107, 44, "2026-11-23", "53/S/NU/2026/12/S2A_53SNU_20261222_0_L2A"),
    "bangkok": (100.50144, 13.75398, 50, "2026-11-21", "47/P/PR/2026/11/S2B_47PPR_20261121_0_L2A"),
    "lisbon": (-9.1498, 38.72509, 24, "2026-11-04", "29/S/MC/2026/11/S2B_29SMC_20261102_0_L2A"),
}


def bounds(lon, lat, width):
    x = width / (2 * 111.32 * cos(radians(lat)))
    y = width / (2 * 111.32)
    return lon - x, lat - y, lon + x, lat + y


def generate(name, lon, lat, width, date, tile):
    box = ",".join(str(round(x, 8)) for x in bounds(lon, lat, 320.))
    query = urlencode(dict(
        SERVICE="WMS", REQUEST="GetMap", VERSION="1.1.1",
        LAYERS="MODIS_Terra_CorrectedReflectance_TrueColor", STYLES="",
        SRS="EPSG:4326", BBOX=box, WIDTH="1280", HEIGHT="1280",
        FORMAT="image/jpeg", TIME=date,
    ))
    nasa = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?" + query
    image = Image.open(BytesIO(check_output(["curl", "-fsSL", "--max-time", "50", nasa])))
    if image.size != (1280, 1280) or not image.getbbox():
        raise ValueError(f"{name}: NASA tile unavailable")
    image.save(f"{name}-region.webp", quality=83)

    source = f"https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/{tile}/TCI.tif"
    with TemporaryDirectory() as tmp:
        target = str(Path(tmp) / "crop.tif")
        check_call([
            "gdalwarp", "-t_srs", "EPSG:4326", "-te", *map(str, bounds(lon, lat, width)),
            "-ts", "1300", "1300", "-r", "bilinear", "-ovr", "2" if width > 40 else "1",
            "/vsicurl/" + source, target,
        ], env={**environ, "GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR",
                "GDAL_HTTP_MULTIRANGE": "SERIAL", "GDAL_HTTP_TIMEOUT": "18",
                "CPL_VSIL_CURL_ALLOWED_EXTENSIONS": ".tif"})
        Image.open(target).save(f"{name}-city.webp", quality=89)


if __name__ == "__main__":
    for key, metadata in CITIES.items():
        generate(key, *metadata)
