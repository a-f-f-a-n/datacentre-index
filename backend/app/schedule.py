"""Foreground, opt-in source monitoring. No jobs run at import time."""
import argparse
from apscheduler.schedulers.blocking import BlockingScheduler
from app.collect import FEEDS, run


def sweep(keys, dry):
    for key in keys:
        print(key, run(key, dry), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("sources", nargs="+", choices=FEEDS)
    parser.add_argument("--terms-reviewed", action="store_true", required=True)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--hours", type=int, default=24, choices=range(6, 169))
    args = parser.parse_args()
    scheduler = BlockingScheduler(timezone="UTC")
    scheduler.add_job(sweep, "interval", hours=args.hours, args=[args.sources, args.dry_run],
                      coalesce=True, max_instances=1)
    scheduler.start()
