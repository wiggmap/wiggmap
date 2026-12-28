"""Offline scenario comparison. Prices, scope and links in project-brain/reality-fournisseurs.md.

Examples:
  python3 world/tools/reality-costs.py
  python3 world/tools/reality-costs.py --visits 3 --minutes 5 15 --json
  python3 world/tools/reality-costs.py --from-media --egress 0.02
"""
import argparse
import json
from decimal import Decimal as D, ROUND_CEILING, ROUND_HALF_UP
from pathlib import Path


# Google Maps Platform global PAYG price per thousand events. Each SKU has
# a separate monthly free allocation. Marginal brackets, not all-units.
LOADS = (100_000, 500_000, 1_000_000, 5_000_000)
TILES = (1_000_000, 5_000_000, 10_000_000, 50_000_000)
DYNAMIC = (5_000, LOADS, ("14", "11.20", "8.40", "4.20", "1.05"))
STATIC = (10_000, LOADS, ("7", "5.60", "4.20", "2.10", ".53"))
STREET_TILES = (100_000, TILES, ("2", "1.60", "1.20", ".60", ".20"))


def money(n):
    return str(D(n).quantize(D(".01"), rounding=ROUND_HALF_UP))


def up(n):
    return int(D(n).to_integral_value(rounding=ROUND_CEILING))


def google(events, sku):
    start, tier_ends, prices = sku
    total = D(0)
    for end, price in zip((*tier_ends, events), prices, strict=True):
        total += max(0, min(events, end) - start) * D(price) / 1000
        start = end
    return total


def r2(gb_months, reads, writes, storage_rate):
    """Standard, one otherwise unused account, whole billing increments."""
    return (max(0, up(gb_months) - 10) * storage_rate
            + max(0, up(D(reads) / 1_000_000) - 10) * D(".36")
            + max(0, up(D(writes) / 1_000_000) - 1) * D("4.50"))


def plan(args, users, minutes):
    walks = users * args.visits
    views = walks * minutes * args.pace
    gets = up((views + walks) * (1 - args.cache / D(100)))
    traffic = (views * args.mb + walks * args.manifest_mb) / 1000
    storage = args.cities * (args.points * args.mb + args.manifest_mb) / 1000
    puts = args.cities * (args.points + 1)  # one full upload this month
    events = views * args.tiles + walks * args.pano_ids
    return {
        "users": users, "minutes": minutes, "walks": walks, "views": views,
        "delivered_GB": money(traffic), "stored_GB_month": money(storage),
        "origin_GET": gets, "origin_PUT": puts,
        "r2_usd": money(r2(storage, gets, puts, args.r2_rate)),
        "alternative_egress_only_usd": money(args.egress * traffic),
        "google_dynamic_usd": money(google(walks * args.instances, DYNAMIC)),
        "google_static_usd": money(google(views, STATIC)),
        "google_tiles_events": events,
        "google_tiles_mean_qpd_30d": up(D(events) / 30),
        "google_tiles_usd": money(google(events, STREET_TILES)),
    }


def check():
    for sku in DYNAMIC, STATIC, STREET_TILES:
        free, breaks, prices = sku
        assert google(free, sku) == 0
        assert google(free + 1, sku) == D(prices[0])/1000
        for i, limit in enumerate(breaks, 1):
            assert google(limit + 1, sku)-google(limit, sku) == D(prices[i])/1000
    assert google(1_000_000, DYNAMIC) == 10_010
    assert google(1_000_000, STATIC) == 4_970
    assert google(10_000_000, STREET_TILES) == 14_200
    assert r2(10, 10_000_000, 1_000_000, D(".0185")) == 0
    assert r2(D("10.001"), 10_000_001, 1_000_001, D(".0185")) == D("4.8785")
    assert money(r2(1_000, 1_000_000, 1_000, D(".0185"))) == "18.32"
    print("OK: free allowances, all marginal prices, unit rounding, R2 example")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--users", type=int, nargs="+", default=[1000, 10000, 100000, 1000000])
    parser.add_argument("--minutes", type=int, nargs="+", default=[2, 10, 30])
    parser.add_argument("--visits", type=int, default=1, help="Walks per monthly user")
    parser.add_argument("--pace", type=int, default=4, help="Loaded positions per minute")
    parser.add_argument("--instances", type=int, default=1, help="Dynamic viewers instantiated per walk")
    parser.add_argument("--tiles", type=int, default=12, help="Billable tiles incl. thumbnails per view")
    parser.add_argument("--pano-ids", type=int, default=1, help="Billable PanoIDs requests per walk")
    parser.add_argument("--mb", type=D, default=D(1), help="MB stored and delivered per position")
    parser.add_argument("--from-media", action="store_true", help="Set --mb from the local mean of numbered WebP photos")
    parser.add_argument("--manifest-mb", type=D, default=D("0.02"))
    parser.add_argument("--cache", type=D, default=D(0), help="Edge hit ratio in percent for R2 GETs only")
    parser.add_argument("--cities", type=int, default=1000)
    parser.add_argument("--points", type=int, default=120, help="Stock per city, not a browsing limit")
    parser.add_argument("--r2-rate", type=D, default=D(".0185"), help="USD per GB-month")
    parser.add_argument("--egress", type=D, default=D(".02"), help="Alternative delivery only, USD/GB")
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--json", action="store_true")
    a = parser.parse_args()
    if a.self_test:
        return check()
    if a.from_media:
        folder = Path(__file__).resolve().parents[1] / "media" / "reality"
        files = [p for p in folder.glob("*/*.webp") if p.stem.isdigit()]
        if not files:
            parser.error("No numbered photos")
        a.mb = D(sum(p.stat().st_size for p in files)) / (1_000_000 * len(files))
        a.measured_images = len(files)
    quantities = (*a.users, *a.minutes, a.visits, a.pace, a.instances, a.tiles, a.cities, a.points)
    if min(quantities) <= 0 or a.pano_ids < 0:
        parser.error("Expect positive counts (PanoIDs may be zero)")
    rates = (a.mb, a.manifest_mb, a.r2_rate, a.egress, a.cache)
    if not all(x.is_finite() and x >= 0 for x in rates) or a.mb == 0 or a.cache > 100:
        parser.error("Check MB, cache and prices")
    rows = [plan(a, users, duration) for users in a.users for duration in a.minutes]
    if a.json:
        print(json.dumps({"settings": vars(a), "rows": rows}, default=str, indent=2))
    else:
        print(f"USD/mois · {a.mb:.4f} Mo/vue · {a.visits} visite(s)/personne · {a.pace} vues/min")
        print("| Personnes | Min | Go | R2 | Sortie seule | Dynamic | Static | Tiles |")
        print("| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
        for r in rows:
            print("| {users} | {minutes} | {delivered_GB} | {r2_usd} | {alternative_egress_only_usd} | "
                  "{google_dynamic_usd} | {google_static_usd} | {google_tiles_usd} |".format(**r))


if __name__ == "__main__":
    main()
