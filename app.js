let items = [
    { detalle: "", cant: 1, precio: 0 }
];

const formatearMoneda = (valor) => {
    if (!valor || valor <= 0) return "";
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        maximumFractionDigits: 0
    }).format(valor).replace('ARS', '$');
};

document.addEventListener('DOMContentLoaded', () => {
    const hoy = new Date().toLocaleDateString('es-AR');
    document.getElementById('out-fecha').textContent = hoy;
    document.getElementById('nota-fecha').textContent = hoy;

    renderizarEditorItems();
    actualizarVistaPresupuesto();
    actualizarVistaNota();
});

// =====================
// NAVEGACIÓN PESTAÑAS
// =====================
function mostrarSeccion(seccion) {
    const esPresupuesto = seccion === 'presupuesto';

    document.getElementById('seccion-presupuesto').classList.toggle('hidden', !esPresupuesto);
    document.getElementById('seccion-nota').classList.toggle('hidden', esPresupuesto);

    document.getElementById('btn-add-item').classList.toggle('hidden', !esPresupuesto);
    document.getElementById('btn-pdf-presupuesto').classList.toggle('hidden', !esPresupuesto);
    document.getElementById('btn-pdf-nota').classList.toggle('hidden', esPresupuesto);
    document.getElementById('btn-email-nota').classList.toggle('hidden', esPresupuesto);

    const tabP = document.getElementById('tab-presupuesto');
    const tabN = document.getElementById('tab-nota');
    if (esPresupuesto) {
        tabP.className = "px-3 py-1.5 rounded text-sm font-semibold bg-[#f04e23] text-white transition";
        tabN.className = "px-3 py-1.5 rounded text-sm font-semibold text-slate-300 hover:text-white transition";
    } else {
        tabN.className = "px-3 py-1.5 rounded text-sm font-semibold bg-[#f04e23] text-white transition";
        tabP.className = "px-3 py-1.5 rounded text-sm font-semibold text-slate-300 hover:text-white transition";
    }
}

// =====================
// PRESUPUESTO
// =====================
function renderizarEditorItems() {
    const container = document.getElementById('lista-items-editor');
    container.innerHTML = '';

    items.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = "bg-slate-50 p-2 rounded border text-xs space-y-1 relative";
        div.innerHTML = `
            <button onclick="eliminarFila(${index})" class="absolute top-1 right-1 text-red-500 hover:text-red-700 font-bold" title="Eliminar">✕</button>
            <input type="text" value="${item.detalle}" placeholder="Detalle del trabajo..." class="w-full border rounded p-1 pr-6 text-xs" oninput="editarItem(${index}, 'detalle', this.value)">
            <div class="flex gap-2">
                <input type="number" value="${item.cant}" min="1" placeholder="Cant" class="w-16 border rounded p-1 text-xs" oninput="editarItem(${index}, 'cant', this.value)">
                <input type="number" value="${item.precio || ''}" min="0" placeholder="Precio $" class="flex-1 border rounded p-1 text-xs" oninput="editarItem(${index}, 'precio', this.value)">
            </div>
        `;
        container.appendChild(div);
    });
}

function editarItem(index, campo, valor) {
    if (campo === 'cant' || campo === 'precio') {
        items[index][campo] = parseFloat(valor) || 0;
    } else {
        items[index][campo] = valor;
    }
    actualizarVistaPresupuesto();
}

function agregarFila() {
    items.push({ detalle: "", cant: 1, precio: 0 });
    renderizarEditorItems();
    actualizarVistaPresupuesto();
}

function eliminarFila(index) {
    items.splice(index, 1);
    if (items.length === 0) {
        items.push({ detalle: "", cant: 1, precio: 0 });
    }
    renderizarEditorItems();
    actualizarVistaPresupuesto();
}

function actualizarVistaPresupuesto() {
    document.getElementById('out-numero').textContent = document.getElementById('in-numero').value;
    document.getElementById('out-gasista').textContent = document.getElementById('in-gasista').value;
    document.getElementById('out-cliente').textContent = document.getElementById('in-cliente').value;
    document.getElementById('out-validez').textContent = document.getElementById('in-validez').value;
    document.getElementById('out-plazo').textContent = document.getElementById('in-plazo').value;

    const notasTexto = document.getElementById('in-notas').value.split('\n').filter(n => n.trim() !== '');
    document.getElementById('out-notas').innerHTML = notasTexto.map(n => `<p>${n}</p>`).join('');

    const tbody = document.getElementById('tabla-items-body');
    tbody.innerHTML = '';
    let total = 0;

    items.forEach(item => {
        const precio = item.precio || 0;
        const cant = item.cant || 0;
        const subtotal = cant * precio;
        total += subtotal;

        const precioTexto = precio > 0 ? formatearMoneda(precio) : "";
        const subtotalTexto = subtotal > 0 ? formatearMoneda(subtotal) : "";

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="py-1.5 pr-2">${item.detalle || ""}</td>
            <td class="py-1.5 text-center">${item.detalle || precio > 0 ? cant : ""}</td>
            <td class="py-1.5 text-right">${precioTexto}</td>
            <td class="py-1.5 text-right font-medium">${subtotalTexto}</td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('out-total').textContent = total > 0 ? formatearMoneda(total) : "$ 0";
}

function generarPDFPresupuesto() {
    const elemento = document.getElementById('presupuesto-hoja');
    const numero = document.getElementById('in-numero').value;
    const opciones = {
        margin: [5, 8, 5, 8], // Márgenes más chicos para que entre todo en 1 A4
        filename: `Presupuesto_AcunaGas_${numero}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    const btn = event.target;
    const textoOriginal = btn.innerHTML;
    btn.innerHTML = "⏳ Generando...";
    btn.disabled = true;

    html2pdf().set(opciones).from(elemento).save().then(() => {
        btn.innerHTML = textoOriginal;
        btn.disabled = false;
    });
}

// =====================
// NOTA AL CLIENTE
// =====================
function actualizarVistaNota() {
    document.getElementById('nota-out-para').textContent = document.getElementById('nota-para').value;
    document.getElementById('nota-out-asunto').textContent = document.getElementById('nota-asunto').value || "Nota";
    document.getElementById('nota-out-cuerpo').textContent = document.getElementById('nota-cuerpo').value;
}

function generarPDFNota() {
    const elemento = document.getElementById('nota-hoja');
    const asunto = document.getElementById('nota-asunto').value || "Nota";
    const opciones = {
        margin: [5, 8, 5, 8],
        filename: `Nota_AcunaGas_${asunto}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    const btn = event.target;
    const textoOriginal = btn.innerHTML;
    btn.innerHTML = "⏳ Generando...";
    btn.disabled = true;

    html2pdf().set(opciones).from(elemento).save().then(() => {
        btn.innerHTML = textoOriginal;
        btn.disabled = false;
    });
}

function enviarNotaPorEmail() {
    const email = document.getElementById('nota-email').value.trim();
    const asunto = document.getElementById('nota-asunto').value || "Nota informativa";
    const cuerpo = document.getElementById('nota-cuerpo').value;

    if (!email) {
        alert("Por favor, ingresá el email del cliente.");
        return;
    }

    const subject = encodeURIComponent(`AcuñaGas - ${asunto}`);
    const body = encodeURIComponent(
        `${cuerpo}\n\n---\nJulio Ceferino Acuña\nGasista Matriculado N° 1262 · Electricidad Domiciliaria\nWhatsApp: 3874891337\nEmail: gasistasalta@gmail.com\nSalta Capital`
    );

    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
}