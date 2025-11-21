/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'islamic-green': '#073229',
                'islamic-gold': '#CDA434'
            },
            fontFamily: {
                montserrat: ['Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif']
            }
        },
    },
    plugins: [],
}
