/* === Folio · Exportación de ficha actual a Markdown (.md) y PDF (impresión limpia) === */
(function () {
    function buildMarkdown(entry) {
        if (!entry) return "";
        const lines = [];
        lines.push(`# ${entry.name || entry.title || "Sin título"}`);
        lines.push("");
        const meta = [];
        if (entry.type) meta.push(`- **Sección:** ${entry.type}`);
        if (entry.group) meta.push(`- **Grupo:** ${entry.group}`);
        if (entry.canonStatus) meta.push(`- **Estado:** ${entry.canonStatus}`);
        if (entry.origin) meta.push(`- **Origen:** ${entry.origin}`);
        if (entry.role) meta.push(`- **Rol:** ${entry.role}`);
        if (entry.faction) meta.push(`- **Facción:** ${entry.faction}`);
        if (entry.essence && entry.essence !== "Ninguna") meta.push(`- **Esencia:** ${entry.essence}`);
        if (meta.length) {
            lines.push(...meta);
            lines.push("");
        }
        if (entry.summary) {
            lines.push("## Resumen");
            lines.push("");
            lines.push(entry.summary.trim());
            lines.push("");
        }
        if (entry.history) {
            lines.push("## Historia / Desarrollo");
            lines.push("");
            lines.push(entry.history.trim());
            lines.push("");
        }
        if (entry.notes) {
            lines.push("## Notas");
            lines.push("");
            lines.push(entry.notes.trim());
            lines.push("");
        }
        return lines.join("\n");
    }

    function slug(str) {
        return (str || "ficha").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ficha";
    }

    document.addEventListener("DOMContentLoaded", () => {
        const mdBtn = document.getElementById("export-entry-md-btn");
        const pdfBtn = document.getElementById("export-entry-pdf-btn");

        mdBtn?.addEventListener("click", () => {
            const entry = (typeof getActiveEntry === "function") ? getActiveEntry() : (window.currentEntry || null);
            if (!entry) return;
            const md = buildMarkdown(entry);
            const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${slug(entry.name || entry.title)}.md`;
            a.click();
            if (typeof showMessage === "function") showMessage("Ficha exportada a Markdown (.md)");
        });

        pdfBtn?.addEventListener("click", () => {
            window.print();
        });
    });
})();
