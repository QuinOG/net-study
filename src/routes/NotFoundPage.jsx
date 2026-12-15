import React from 'react';
import { ButtonLink } from '../components/foundations/Primitives';
import { Device, DeviceDefs } from '../components/landing/LandingArt';

export default function NotFoundPage() {
  return <main className="nq-route-state" data-route-focus tabIndex="-1" aria-labelledby="not-found-title"><div className="nq-route-state__panel">
    <div className="nq-route-state__link" aria-hidden="true">
      <DeviceDefs />
      <span className="nq-route-state__node"><Device index={0} /></span>
      <span className="nq-route-state__cable"><span className="nq-route-state__signal" /></span>
      <span className="nq-route-state__pip"><img src="/pip/pip.webp" width="250" height="250" alt="" /></span>
      <span className="nq-route-state__cable nq-route-state__cable--loose" />
      <span className="nq-route-state__node nq-route-state__node--missing">?</span>
    </div>
    <h1 id="not-found-title">Page not found</h1>
    <p>Nothing is plugged in at this address. Check the link, or return home.</p>
    <div className="nq-route-state__actions"><ButtonLink to="/">Return home</ButtonLink></div>
  </div></main>;
}
