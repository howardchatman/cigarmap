import { Layout } from "@/components/Layout";
import { Plans } from "../Club";
export default function Pricing() {
  return (
    <Layout>
      <div className="club shell">
        <div className="wrap">
          <p className="accent">FOR LOUNGE OWNERS</p>
          <h1>Get found before the first visit.</h1>
          <p>
            Claim your page for free. Move up in city searches and turn your
            next tasting or meetup into a reason to visit.
          </p>
          <Plans />
          <h2>Hosting a single event?</h2>
          <p>
            Anyone with an account can post an event for $5. Silver and Gold
            include calendar posts for your claimed venue.
          </p>
          <a className="cta" href="/?view=events">
            Open calendar
          </a>
        </div>
      </div>
    </Layout>
  );
}
