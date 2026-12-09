# Bloodline frontend

React dashboard for the Bloodline Inventory API in `backend-cia`.

## Run locally

1. Start the API from the `backend-cia` folder with `npm start` (default: `http://localhost:3001`).
2. From this folder, install dependencies and start the frontend:

   ```bash
   npm install
   npm run dev
   ```

3. Open the Vite URL shown in the terminal and sign in with one of the demo accounts:
   - Admin: `admin` / `admin123`
   - Member: `user` / `user123`

The frontend sends the signed-in username in the `x-user` header, matching the API's local demo authentication. For a different API origin, set `VITE_API_URL` before starting or building the app. The default is `http://localhost:3001`.
