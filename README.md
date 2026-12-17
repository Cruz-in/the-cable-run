# The Cable Field Guide

A one-page guide to the Physical Layer of the OSI model: how bits travel as electricity through copper,
as light through glass fiber, and as radio waves through the air. Built for a Networking Essentials
summative ("The Ultimate Cable Guide") as a website instead of a poster.

Follow one cable down the page as it changes from twisted pair to coax, fiber and wireless, ending at a
network card. It covers T568A/B wiring, Cat 5 to Cat 8, interference, real-world scenarios and a quiz.

## View it

Open `index.html` in a browser. There is no build step: plain HTML, CSS and JavaScript.

## Built with

- Semantic HTML, CSS (scroll-driven animations, container units) and a little JavaScript
- [Three.js](https://threejs.org/) for the 3D cable in the hero (wide screens only)
- [Archivo](https://fonts.google.com/specimen/Archivo) from Google Fonts
- Aims for WCAG AAA: 7:1 text contrast, 44px touch targets, visible focus, reduced motion respected,
  and it works without JavaScript

Design decisions are logged in [docs/decisions.md](docs/decisions.md). Hero layout inspired by
Orizon Design's "New Way Of Living" shot on Dribbble.
