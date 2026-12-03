/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        "bg-base": "#FAF8F5",
        surface: "#FFFFFF",
        ink: "#2B2622",
        "ink-soft": "#8A8078",
        terracotta: "#C97C6D",
        sage: "#A8B5A0",
        blush: "#F2C6C2",
        hairline: "#ECE7E1",
        danger: "#B94A3D",
      },
      fontFamily: {
        display: ["Sora_600SemiBold"],
        body: ["Inter_400Regular"],
      },
    },
  },
  plugins: [],
};
