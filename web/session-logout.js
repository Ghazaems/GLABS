document.querySelectorAll(".session-logout").forEach(button => {
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const response = await fetch("/api/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      try { sessionStorage.removeItem("gk_ok"); } catch {}
      location.replace("/gate.html?relock=1");
    } catch {
      window.alert("Belum berhasil keluar. Coba lagi.");
      button.disabled = false;
    }
  });
});
