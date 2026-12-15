// Your work. Each entry is one card on the canvas.
//   src       the picture, e.g. "images/my-project.jpg" (about 760px on the long side is plenty)
//   alt       a short description of the picture, for screen readers
//   width,    the card's shape: match it to the picture's proportions
//   height    (in px at full scale; about 300 on the long side)
//   project   shown under the card on hover (serif); leave project and services empty for no caption
//   services  shown under the project name (small grey sans)
//   crop      optional { left, top, width, height } in px: where the picture sits inside the card.
//             Without it the picture fills the card (cropped to fit).
window.INFINITE_CANVAS_PIECES = [
  {"src": "images/photo-01.webp", "alt": "Portrait under cherry blossoms, holding a camera rig and a flash", "width": 220, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-02.webp", "alt": "Soccer player warming up on the pitch as a photographer shoots behind her", "width": 300, "height": 200, "project": "", "services": ""},
  {"src": "images/photo-03.webp", "alt": "Photographer grinning on the Giants sideline with a long lens", "width": 240, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-04.webp", "alt": "Photographer with two cameras in front of an Atlanta Dream backdrop", "width": 200, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-05.webp", "alt": "Photographer with arms crossed in front of a red ATL wall", "width": 200, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-06.webp", "alt": "Two friends smiling in an arena tunnel", "width": 240, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-07.webp", "alt": "Gotham FC media team in confetti at the 2025 NWSL Champions celebration", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-08.webp", "alt": "Giants receiver making a catch in the end zone", "width": 240, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-09.webp", "alt": "LeBron James quote graphic about Jordin Canada", "width": 240, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-10.webp", "alt": "A-Town Reebok posters pasted on a boarded-up storefront", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-11.webp", "alt": "Handwritten game-day shot plan on a bar table", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-12.webp", "alt": "Group selfie in a photo studio", "width": 169, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-13.webp", "alt": "Black and white film photo of two people laughing at a gallery show", "width": 300, "height": 199, "project": "", "services": ""},
  {"src": "images/photo-14.webp", "alt": "Two runners racing down a city street", "width": 200, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-15.webp", "alt": "Peanuts comic of Snoopy typing in the middle of the night", "width": 300, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-16.webp", "alt": "Reading The Alchemist in bed", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-17.webp", "alt": "Eating ramen at a window table", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-18.webp", "alt": "Two friends at an Atlanta Track Club finish-line backdrop", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-19.webp", "alt": "On the MetLife Stadium field after Thursday Night Football", "width": 200, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-20.webp", "alt": "Studio set with a painted orange backdrop and Profoto lights", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-21.webp", "alt": "Selfie in an empty school gym", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-22.webp", "alt": "Selfie above the bay with the Golden Gate Bridge behind", "width": 300, "height": 225, "project": "", "services": ""},
  {"src": "images/photo-23.webp", "alt": "Rows of road bikes on a rack in a brick-walled bike shop", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-24.webp", "alt": "Photography workshop group in a studio loft", "width": 200, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-25.webp", "alt": "Selfie with a friend under arena lights", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-26.webp", "alt": "Instax camera surrounded by instant prints on a court", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-27.webp", "alt": "Glazed donut held up on a sunny street corner", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-28.webp", "alt": "Photographer in silhouette walking past a player on the bleachers", "width": 169, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-29.webp", "alt": "Camera bodies, lenses and a flash laid out on a table", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-30.webp", "alt": "Camera rig on the sideline of a lit stadium at night", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-31.webp", "alt": "Group road ride stopped at a stop sign", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-32.webp", "alt": "Gusto takeout bag on the patio in front of the shop", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-33.webp", "alt": "Whole Foods florist wrapping a bouquet", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-34.webp", "alt": "Pok\u00e9mon ranked battle eight-win-streak screen", "width": 300, "height": 169, "project": "", "services": ""},
  {"src": "images/photo-35.webp", "alt": "Washington Spirit player and photographer posing by the field", "width": 300, "height": 200, "project": "", "services": ""},
  {"src": "images/photo-36.webp", "alt": "Remote camera clamped above the court at State Farm Arena", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-37.webp", "alt": "Holding a childhood swing photo in the same playground", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-38.webp", "alt": "Signed instant portraits held up in a photo studio", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-39.webp", "alt": "Orange seamless backdrop set up beside a basketball court", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-40.webp", "alt": "Wide-angle group selfie in an elevator", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-41.webp", "alt": "Back-seat selfie with two friends", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-42.webp", "alt": "Selfie with an interviewer holding a branded mic", "width": 225, "height": 300, "project": "", "services": ""},
  {"src": "images/photo-43.webp", "alt": "Standing in front of a framed portrait at a gallery show", "width": 240, "height": 300, "project": "", "services": ""},
];
