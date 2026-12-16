/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-8d0d8005'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "5125a0a955b1b28ac880c2f078a5be45"
  }, {
    "url": "pwa-512x512.png",
    "revision": "5d9b916fb0f8c8ff2833bc8ec1dcdd6a"
  }, {
    "url": "pwa-192x192.png",
    "revision": "6fd7d54633c4a428666a04a912907d9d"
  }, {
    "url": "index.html",
    "revision": "b63a0d66f94ac8caad2db0e124c22ae9"
  }, {
    "url": "icon.svg",
    "revision": "0d88b64d7803b32a9427a99e3ec36ce2"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "2bd985801a0ee44909d209a4b6a13d12"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-DsNUIiSI.js",
    "revision": null
  }, {
    "url": "assets/web-CaCOrk21.js",
    "revision": null
  }, {
    "url": "assets/purify.es-BQJV6A36.js",
    "revision": null
  }, {
    "url": "assets/index.es-Bxw1P8YQ.js",
    "revision": null
  }, {
    "url": "assets/index-BfJLGHRZ.css",
    "revision": null
  }, {
    "url": "assets/index-BHF4r0Cn.js",
    "revision": null
  }, {
    "url": "assets/html2canvas-D0vHCdx6.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "2bd985801a0ee44909d209a4b6a13d12"
  }, {
    "url": "icon.svg",
    "revision": "0d88b64d7803b32a9427a99e3ec36ce2"
  }, {
    "url": "pwa-192x192.png",
    "revision": "6fd7d54633c4a428666a04a912907d9d"
  }, {
    "url": "pwa-512x512.png",
    "revision": "5d9b916fb0f8c8ff2833bc8ec1dcdd6a"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "5125a0a955b1b28ac880c2f078a5be45"
  }, {
    "url": "manifest.webmanifest",
    "revision": "2defbd3a021937deea16d13e16e4fac3"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(({
    url,
    request
  }) => url.origin === self.location.origin && !url.pathname.startsWith("/api/") && (request.destination === "script" || request.destination === "style" || request.destination === "image" || request.destination === "font" || url.pathname.startsWith("/src/") || url.pathname.startsWith("/@") || url.pathname.startsWith("/node_modules/")), new workbox.NetworkFirst({
    "cacheName": "app-runtime-assets",
    "networkTimeoutSeconds": 4,
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 250,
      maxAgeSeconds: 2592000
    }), new workbox.CacheableResponsePlugin({
      statuses: [200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
