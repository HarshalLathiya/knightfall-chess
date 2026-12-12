/**
 * Knightfall Chess - Staunton Vector Piece Library
 */
(function (root) {
  'use strict';

  const WHITE_FILL = '#f8f5ee';
  const WHITE_STROKE = '#1f242d';
  const BLACK_FILL = '#222731';
  const BLACK_STROKE = '#12151b';
  const BLACK_DETAIL = '#cfd6e2';

  function wrapSvg(inner, color, type) {
    return `<svg class="chess-piece-svg chess-piece--${color}" viewBox="0 0 45 45" aria-hidden="true" data-piece="${color}${type}">${inner}</svg>`;
  }

  function pieceInner(color, type) {
    const isWhite = color === 'w';
    const fill = isWhite ? WHITE_FILL : BLACK_FILL;
    const stroke = isWhite ? WHITE_STROKE : BLACK_STROKE;
    const detail = isWhite ? WHITE_STROKE : BLACK_DETAIL;

    switch (type) {
      case 'P':
        return `
          <path d="M22.5,9 c-2.21,0-4,1.79-4,4 c0,0.89,0.29,1.71,0.78,2.38 C17.33,16.5,16,18.59,16,21 c0,2.03,0.94,3.84,2.41,5.03 C15.41,27.09,11,31.58,11,39.5 H34 c0-7.92-4.41-12.41-7.41-13.47 C28.06,24.84,29,23.03,29,21 c0-2.41-1.33-4.5-3.28-5.62 C26.21,14.71,26.5,13.89,26.5,13 C26.5,10.79,24.71,9,22.5,9 z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        `;

      case 'R':
        return `
          <g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9,39 L36,39 L36,36 L9,36 L9,39 z"/>
            <path d="M12.5,32 L14,29.5 L31,29.5 L32.5,32 L12.5,32 z"/>
            <path d="M12,36 L12,32 L33,32 L33,36 L12,36 z"/>
            <path d="M14,29.5 L14,16.5 L31,16.5 L31,29.5 L14,29.5 z"/>
            <path d="M14,16.5 L11,14 L34,14 L31,16.5 L14,16.5 z"/>
            <path d="M11,14 L11,9 L15,9 L15,11 L20,11 L20,9 L25,9 L25,11 L30,11 L30,9 L34,9 L34,14 L11,14 z"/>
          </g>
          ${!isWhite ? `
            <path d="M12,35.5 L33,35.5 M13,31.5 L32,31.5 M14,29.5 L31,29.5 M14,16.5 L31,16.5 M11,14 L34,14"
              fill="none" stroke="${detail}" stroke-width="1" stroke-linecap="round"/>
          ` : ''}
        `;

      case 'N':
        return `
          <g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22,10 C32.5,11 38.5,18 38,39 L15,39 C15,30 25,32.5 23,18"/>
            <path d="M24,18 C24.38,20.91 18.45,25.37 16,27 C13,29 13.18,31.34 11,31 C9.958,30.06 12.41,27.96 11,28 C10,28 11.19,29.23 10,30 C9,30 5.997,31 6,26 C6,24 12,14 12,14 C12,14 13.89,12.1 14,10.5 C13.27,9.506 13.5,8.5 13.5,7.5 C14.5,6.5 16.5,10 16.5,10 L18.5,10 C18.5,10 19.28,8.008 21,7 C22,7 22,10 22,10"/>
          </g>
          <circle cx="15" cy="15.5" r="1.1" fill="${detail}"/>
          <path d="M9.5,25.5 A0.5,0.5 0 1,1 8.5,25.5" fill="${detail}"/>
          ${!isWhite ? `
            <path d="M24.55,10.4 L24.1,11.85 L24.6,12 C27.75,13 30.25,14.49 32.5,18.75 C34.75,23.01 35.75,29.06 35.25,39 L35.2,39.5 L37.45,39.5 L37.5,39 C38,28.94 36.62,22.15 34.25,17.66 C31.88,13.17 28.46,11.02 25.06,10.5 L24.55,10.4 z"
              fill="${detail}" opacity="0.22"/>
          ` : ''}
        `;

      case 'B':
        return `
          <g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9,36 C12.39,35.03 19.11,36.43 22.5,34 C25.89,36.43 32.61,35.03 36,36 C36,36 37.65,36.54 39,38 C38.32,38.97 37.35,38.99 36,38.5 C32.61,37.53 25.89,38.96 22.5,37.5 C19.11,38.96 12.39,37.53 9,38.5 C7.646,38.99 6.677,38.97 6,38 C7.354,36.06 9,36 9,36 z"/>
            <path d="M15,32 C17.5,34.5 27.5,34.5 30,32 C30.5,30.5 30,30 30,30 C30,27.5 27.5,26 27.5,26 C33,24.5 33.5,14.5 22.5,10.5 C11.5,14.5 12,24.5 17.5,26 C17.5,26 15,27.5 15,30 C15,30 14.5,30.5 15,32 z"/>
            <circle cx="22.5" cy="8" r="2.5"/>
          </g>
          <path d="M17.5,26 L27.5,26 M15,30 L30,30 M22.5,15.5 L22.5,20.5 M20,18 L25,18"
            fill="none" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>
        `;

      case 'Q':
        return `
          <g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="6" cy="12" r="2.6"/>
            <circle cx="14" cy="9" r="2.6"/>
            <circle cx="22.5" cy="8" r="2.6"/>
            <circle cx="31" cy="9" r="2.6"/>
            <circle cx="39" cy="12" r="2.6"/>
            <path d="M9,26 C17.5,24.5 30,24.5 36,26 L38.5,13.5 L31,25 L30.7,10.9 L25.5,24.5 L22.5,10 L19.5,24.5 L14.3,10.9 L14,25 L6.5,13.5 L9,26 z"/>
            <path d="M9,26 C9,28 10.5,28 11.5,30 C12.5,31.5 12.5,31 12,33.5 C10.5,34.5 10.5,36 10.5,36 C9,37.5 11,38.5 11,38.5 C17.5,39.5 27.5,39.5 34,38.5 C34,38.5 35.5,37.5 34,36 C34,36 34.5,34.5 33,33.5 C32.5,31 32.5,31.5 33.5,30 C34.5,28 36,28 36,26 C27.5,24.5 17.5,24.5 9,26 z"/>
          </g>
          <path d="M11.5,30 C15,29 30,29 33.5,30 M12,33.5 C18,32.5 27,32.5 33,33.5"
            fill="none" stroke="${detail}" stroke-width="1.2" stroke-linecap="round"/>
        `;

      case 'K':
        return `
          <g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22.5,11.63 L22.5,6" fill="none" stroke="${stroke}" stroke-width="1.7"/>
            <path d="M20,8 L25,8" fill="none" stroke="${stroke}" stroke-width="1.7"/>
            <path d="M22.5,25 C22.5,25 27,17.5 25.5,14.5 C25.5,14.5 24.5,12 22.5,12 C20.5,12 19.5,14.5 19.5,14.5 C18,17.5 22.5,25 22.5,25"/>
            <path d="M11.5,37 C17,40.5 27,40.5 32.5,37 L32.5,30 C32.5,30 41.5,25.5 38.5,19.5 C34.5,13 25,16 22.5,23.5 L22.5,27 L22.5,23.5 C19,16 9.5,13 6.5,19.5 C3.5,25.5 11.5,29.5 11.5,29.5 L11.5,37 z"/>
          </g>
          <path d="M11.5,30 C17,27 27,27 32.5,30 M11.5,33.5 C17,30.5 27,30.5 32.5,33.5 M11.5,37 C17,34 27,34 32.5,37"
            fill="none" stroke="${detail}" stroke-width="1.2" stroke-linecap="round"/>
        `;

      default:
        return '';
    }
  }

  function renderPieceSVG(piece) {
    if (!piece || piece.length !== 2) return '';
    return wrapSvg(pieceInner(piece[0], piece[1]), piece[0], piece[1]);
  }

  root.Knightfall = root.Knightfall || {};
  root.Knightfall.Pieces = { renderPieceSVG };
})(typeof globalThis !== 'undefined' ? globalThis : window);