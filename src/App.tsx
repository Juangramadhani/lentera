import { BrowserRouter, Routes, Route } from "react-router-dom";
import GalleryPage from "./pages/GalleryPage";
import ChatPage from "./pages/ChatPage";
import DebatePage from "./pages/DebatePage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<GalleryPage />} />
        <Route path="/chat/:id" element={<ChatPage />} />
        <Route path="/debate" element={<DebatePage />} />
      </Routes>
    </BrowserRouter>
  );
}
