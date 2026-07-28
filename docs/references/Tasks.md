# Tasks
1. When the user buy a new ship he should get money for the old ship. it should be the 60% of the original price.
2. Add a confirm modal to ship buy.
3. the app should use the days of travelling with inapp time. But the travelling shouldn't be more than 1 real life minute
4. Add keyboard shortcuts and add a footer too the app. add shortkeys info to the footer, and show them on a modal 
5. the current market and other beige bacgrounded elements should get a nice paper like pattern, use this technique:
'''
A bit of box shadow :

Copy
    #parchment {
  position: absolute;
  display: flex;
    width: 75%;
  min-height: calc((1vw + 1vh) * 75);
  /* center page with absolute position */
  top: 0%; left: 50%; transform: translate(-50%, 0);
  margin: 2em 0;
    padding: 4em;
    box-shadow: 2px 3px 20px black, 0 0 60px #8a4d0f inset;
    background: #fffef0;
  filter: url(#wavy2);
}
and a bit of SVG feTurbulence as filter :

Copy
<div id="parchment"></div>
...
<svg>
  <filter id="wavy2">
    <feTurbulence x="0" y="0" baseFrequency="0.02" numOctaves="5" seed="1"></feTurbulence>
    <feDisplacementMap in="SourceGraphic" scale="20" />
  </filter>
</svg>
'''

6. Use "Réal" for currency and use real Caribbean city names like Tortuga, Nassau, Port Royal, Cayman, Kingston, Havanna, Belize, etc.
7. Add more ships and these should have real advantages and disadvantages that the game will use. Add a new menu called shipyard where the user can buy ships. Ships should have an image like. use these ships and images public/ships folder. Give them custom attributes. (Sizes: cutter -> scooner -> caravelle -> brigg -> barque). Also add a daily cost for the ship. It shouldn't be too expensive.
8. [out of scope] Add the Pirate game mechanics from this documentation: docs/superpowers/specs/plan.md
