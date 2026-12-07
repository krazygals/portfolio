# Oriana Olmstead — Portfolio

Astro + React + Three.js + GSAP portfolio site.

## Local development

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:4321](http://127.0.0.1:4321).

## Neural network hero

The home page mounts an interactive 3D neural network (`src/components/NeuralNetwork.tsx`):

- Camera opens on the **NOVA** project neuron, then eases out to a bust made of connections
- Pointer motion displaces nearby synapses and fires electrical pulses
- Hovering project neurons shows previews; clicking opens the matching work destination
- Existing `#bg-pixels` particles yield into the network on `neural-network:awaken`

## Pronoia (local mockup only)

The Pronoia LLC / Jingtix mockup lives on branch `cursor/local-dev-setup-0d8e` for local viewing — it is not production.

```bash
git checkout cursor/local-dev-setup-0d8e
npm run setup
npm run develop
```

Switch back to the portfolio with `git checkout main`.
