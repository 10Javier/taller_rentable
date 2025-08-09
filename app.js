// --- FASE 2: LÓGICA DE LA APLICACIÓN ---

document.addEventListener('DOMContentLoaded', () => {

    // --- Base de Datos en Memoria ---
    let db = {
        user: {
            name: "Artista Ejemplo",
            costPerHour: 15.0, // S/
            desiredProfitFixed: 50, // S/
            indirectCostsPercentage: 10 // %
        },
        materials: [
            { id: 1, name: "Arcilla Roja", price: 25.50, packageSize: 10, unit: "kg", costPerUnit: 2.55 },
            { id: 2, name: "Esmalte Blanco Brillante", price: 15.00, packageSize: 1, unit: "litro", costPerUnit: 15.00 },
        ],
        projects: [
            { id: 1, name: "Jarrón de Cerámica 'Ondas'", estimatedTime: 5, commission: 0 },
        ],
        materialsPerProject: [
            { id: 1, projectId: 1, materialId: 1, quantity: 2.5 }, 
            { id: 2, projectId: 1, materialId: 2, quantity: 0.2 }, 
        ]
    };

    if (localStorage.getItem('tallerRentableDB')) {
        db = JSON.parse(localStorage.getItem('tallerRentableDB'));
    }

    // --- Estado de la Aplicación ---
    const state = {
        currentScreen: 'login-screen',
        activeTab: 'project-list-view',
        activeProject: null,
        formMode: 'new',
        editingId: null,
        history: ['login-screen']
    };

    // --- Selectores del DOM ---
    const screens = document.querySelectorAll('.screen');
    const loginBtn = document.getElementById('login-btn');
    const navTabs = document.querySelectorAll('.nav-tab');
    const fab = document.getElementById('fab');
    const formTitle = document.getElementById('form-title');
    const materialForm = document.getElementById('material-form');
    const projectForm = document.getElementById('project-form');
    const addMaterialToProjectForm = document.getElementById('add-material-to-project-form');
    const deleteMaterialBtn = document.getElementById('delete-material-btn');
    const deleteProjectBtn = document.getElementById('delete-project-btn');
    const saveProfileBtn = document.getElementById('save-profile-btn');

    // --- Lógica de Navegación ---
    function navigateTo(screenId) {
        if (state.currentScreen !== screenId) {
            state.history.push(screenId);
        }
        screens.forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
        state.currentScreen = screenId;
    }

    function goBack() {
        if (state.history.length > 1) {
            state.history.pop();
            const previousScreenId = state.history[state.history.length - 1];
            state.history.pop();
            navigateTo(previousScreenId);
        }
    }

    function goBackToMain() {
        state.history = ['login-screen'];
        navigateTo('main-screen');
    };

    // --- Lógica de Renderizado ---
    function renderProjectList() {
        const container = document.getElementById('project-list-view');
        container.innerHTML = '<h2>Mis Proyectos</h2>';
        if (db.projects.length === 0) {
            container.innerHTML += '<p>Aún no has creado ningún proyecto. ¡Pulsa el botón + para empezar!</p>';
            return;
        }
        db.projects.forEach(p => {
            const projectEl = document.createElement('div');
            projectEl.className = 'list-item';
            projectEl.innerHTML = `
                <div class="list-item-content" data-project-id="${p.id}">
                    <h3>${p.name}</h3>
                    <p>Tiempo estimado: ${p.estimatedTime} horas</p>
                </div>
                <button class="list-item-delete-btn" data-project-id="${p.id}">&times;</button>
            `;
            container.appendChild(projectEl);
        });
    }

    function renderMaterialList() {
        const container = document.getElementById('material-list-view');
        container.innerHTML = '<h2>Mis Materiales</h2>';
        if (db.materials.length === 0) {
            container.innerHTML += '<p>Aún no tienes materiales. ¡Pulsa el botón + para añadir tu primer material!</p>';
            return;
        }
        db.materials.forEach(m => {
            const materialEl = document.createElement('div');
            materialEl.className = 'list-item';
            materialEl.innerHTML = `
                <div class="list-item-content" data-material-id="${m.id}">
                    <h3>${m.name}</h3>
                    <p>${formatCurrency(m.costPerUnit)} por ${m.unit}</p>
                </div>`;
            container.appendChild(materialEl);
        });
    }

    function renderProfile() {
        document.getElementById('user-cost-hour').value = db.user.costPerHour;
        document.getElementById('user-profit-fixed').value = db.user.desiredProfitFixed;
        document.getElementById('user-indirect-costs').value = db.user.indirectCostsPercentage;
    }

    function showProjectDetail(projectId) {
        state.activeProject = db.projects.find(p => p.id === projectId);
        if (!state.activeProject) return;

        document.getElementById('detail-project-name').innerText = state.activeProject.name;
        document.getElementById('detail-project-time').innerText = `Tiempo Estimado: ${state.activeProject.estimatedTime} horas`;

        calculateAndRenderPriceAnalysis();
        renderProjectMaterialsList();
        navigateTo('detail-screen');
    }

    function calculateAndRenderPriceAnalysis() {
        if (!state.activeProject) return;
        const project = state.activeProject;

        // 1. Costo de Materiales (CORREGIDO)
        const materialsCost = db.materialsPerProject
            .filter(mpp => mpp.projectId === project.id)
            .reduce((total, mpp) => {
                const material = db.materials.find(m => m.id === mpp.materialId);
                return total + (material ? material.costPerUnit * mpp.quantity : 0);
            }, 0);

        // 2. Costo Mano de Obra
        const laborCost = project.estimatedTime * db.user.costPerHour;
        
        // Costo base (Materiales + Mano de Obra)
        const baseCost = materialsCost + laborCost;

        // 3. Costos Indirectos (NUEVA LÓGICA)
        const indirectCostsValue = baseCost * (db.user.indirectCostsPercentage / 100);

        // 4. Costo Total de Producción
        const totalProductionCost = baseCost + indirectCostsValue;

        // 5. Ganancia y Comisión (NUEVA LÓGICA)
        const desiredProfit = db.user.desiredProfitFixed;
        const priceBeforeCommission = totalProductionCost + desiredProfit;
        const commissionPercentage = project.commission / 100;
        const finalSalePrice = commissionPercentage < 1 ? priceBeforeCommission / (1 - commissionPercentage) : priceBeforeCommission;

        const container = document.getElementById('analysis-content');
        container.innerHTML = `
            <div class="analysis-row"><span>Costo de Materiales</span> <span>${formatCurrency(materialsCost)}</span></div>
            <div class="analysis-row"><span>Mano de Obra</span> <span>${formatCurrency(laborCost)}</span></div>
            <div class="analysis-row"><span>Costos Indirectos (${db.user.indirectCostsPercentage}%)</span> <span>${formatCurrency(indirectCostsValue)}</span></div>
            <div class="analysis-row" style="border-top: 2px solid var(--border-color); font-weight: bold; margin-top: 5px; padding-top: 10px;">
                <span>Costo Total Producción</span> <span>${formatCurrency(totalProductionCost)}</span>
            </div>
            <div class="analysis-row"><span>Ganancia Deseada</span> <span>${formatCurrency(desiredProfit)}</span></div>
            <div class="analysis-row">
                <span>Comisión (%)</span>
                <input type="number" value="${project.commission}" data-action="update-commission" step="1">
            </div>
        `;
        document.getElementById('final-sale-price').innerText = formatCurrency(finalSalePrice);
    }

    function renderProjectMaterialsList() {
        const container = document.getElementById('project-materials-list');
        container.innerHTML = '';
        const projectMaterials = db.materialsPerProject.filter(mpp => mpp.projectId === state.activeProject.id);

        if (projectMaterials.length === 0) {
            container.innerHTML = '<p>No se han añadido materiales a este proyecto.</p>';
            return;
        }

        projectMaterials.forEach(mpp => {
            const material = db.materials.find(m => m.id === mpp.materialId);
            if (!material) return;
            const item = document.createElement('div');
            item.className = 'list-item';
            item.innerHTML = `
                <div>
                    <h3>${material.name}</h3>
                    <p>${mpp.quantity} ${material.unit}</p>
                </div>
                <button class="remove-material-btn" data-mpp-id="${mpp.id}">&times;</button>
            `;
            container.appendChild(item);
        });
    }

    // --- Lógica de Formularios ---
    function showMaterialForm(mode, id = null) {
        state.formMode = mode;
        state.editingId = id;
        materialForm.style.display = 'block';
        projectForm.style.display = 'none';
        addMaterialToProjectForm.style.display = 'none';
        materialForm.reset();
        deleteMaterialBtn.style.display = 'none';

        if (mode === 'edit' && id) {
            formTitle.innerText = 'Editar Material';
            const material = db.materials.find(m => m.id === id);
            document.getElementById('material-name').value = material.name;
            document.getElementById('material-price').value = material.price;
            document.getElementById('material-package-size').value = material.packageSize;
            document.getElementById('material-unit').value = material.unit;
            deleteMaterialBtn.style.display = 'block';
        } else {
            formTitle.innerText = 'Nuevo Material';
        }
        navigateTo('form-screen');
    }

    function showProjectForm(mode, id = null) {
        state.formMode = mode;
        state.editingId = id;
        projectForm.style.display = 'block';
        materialForm.style.display = 'none';
        addMaterialToProjectForm.style.display = 'none';
        projectForm.reset();
        deleteProjectBtn.style.display = 'none';

        if (mode === 'edit' && id) {
            formTitle.innerText = 'Editar Proyecto';
            const project = db.projects.find(p => p.id === id);
            document.getElementById('project-name').value = project.name;
            document.getElementById('project-time').value = project.estimatedTime;
            deleteProjectBtn.style.display = 'block';
        } else {
            formTitle.innerText = 'Nuevo Proyecto';
        }
        navigateTo('form-screen');
    }

    function showAddMaterialToProjectForm() {
        state.formMode = 'new';
        addMaterialToProjectForm.style.display = 'block';
        materialForm.style.display = 'none';
        projectForm.style.display = 'none';
        addMaterialToProjectForm.reset();
        formTitle.innerText = 'Añadir Material';
        const select = document.getElementById('amp-material-select');
        select.innerHTML = '<option value="">-- Elige un material --</option>';
        db.materials.forEach(m => {
            select.innerHTML += `<option value="${m.id}">${m.name} (${m.unit})</option>`;
        });
        document.getElementById('amp-unit-display').innerText = '';
        navigateTo('form-screen');
    };

    // --- Lógica CRUD y Persistencia ---
    function saveDB() {
        localStorage.setItem('tallerRentableDB', JSON.stringify(db));
    }

    materialForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const price = parseFloat(document.getElementById('material-price').value);
        const size = parseFloat(document.getElementById('material-package-size').value);
        
        const materialData = {
            id: state.formMode === 'edit' ? state.editingId : Date.now(),
            name: document.getElementById('material-name').value,
            price: price,
            packageSize: size,
            unit: document.getElementById('material-unit').value,
            costPerUnit: size > 0 ? price / size : 0
        };

        if (state.formMode === 'edit') {
            const index = db.materials.findIndex(m => m.id === state.editingId);
            if (index !== -1) db.materials[index] = materialData;
        } else {
            db.materials.push(materialData);
        }
        saveDB();
        goBackToMain();
        document.querySelector('.nav-tab[data-target="material-list-view"]').click();
    });

    projectForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const projectData = {
            id: state.formMode === 'edit' ? state.editingId : Date.now(),
            name: document.getElementById('project-name').value,
            estimatedTime: parseFloat(document.getElementById('project-time').value),
            commission: state.formMode === 'edit' ? db.projects.find(p => p.id === state.editingId).commission : 0 // CORREGIDO: Default commission 0
        };

        if (state.formMode === 'edit') {
            const index = db.projects.findIndex(p => p.id === state.editingId);
            if(index !== -1) db.projects[index] = projectData;
        } else {
            db.projects.push(projectData);
        }
        saveDB();
        goBackToMain();
        document.querySelector('.nav-tab[data-target="project-list-view"]').click();
    });

    addMaterialToProjectForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const materialId = parseInt(document.getElementById('amp-material-select').value);
        const quantity = parseFloat(document.getElementById('amp-quantity').value);
        if (!materialId || !quantity || !state.activeProject) return;

        db.materialsPerProject.push({
            id: Date.now(),
            projectId: state.activeProject.id,
            materialId: materialId,
            quantity: quantity
        });
        saveDB();
        showProjectDetail(state.activeProject.id);
    });
    
    // --- Delegación de Eventos ---
    document.body.addEventListener('click', (e) => {
        const action = e.target.dataset.action;
        if (action) {
            if (action === 'go-back') goBack();
            if (action === 'go-back-main') goBackToMain();
            if (action === 'edit-current-project') showProjectForm('edit', state.activeProject.id);
            if (action === 'show-add-material-form') showAddMaterialToProjectForm();
        }

        const projectContent = e.target.closest('.list-item-content[data-project-id]');
        if(projectContent) {
            showProjectDetail(parseInt(projectContent.dataset.projectId));
        }

        const materialContent = e.target.closest('.list-item-content[data-material-id]');
        if(materialContent) {
            showMaterialForm('edit', parseInt(materialContent.dataset.materialId));
        }

        const deleteProjectBtn = e.target.closest('.list-item-delete-btn[data-project-id]');
        if(deleteProjectBtn) {
            const projectId = parseInt(deleteProjectBtn.dataset.projectId);
            if(confirm(`¿Estás seguro de que quieres eliminar este proyecto?`)){
                db.projects = db.projects.filter(p => p.id !== projectId);
                db.materialsPerProject = db.materialsPerProject.filter(mpp => mpp.projectId !== projectId);
                saveDB();
                renderProjectList();
            }
        }

        const removeMaterialBtn = e.target.closest('.remove-material-btn[data-mpp-id]');
        if (removeMaterialBtn) {
            const mppId = parseInt(removeMaterialBtn.dataset.mppId);
            db.materialsPerProject = db.materialsPerProject.filter(mpp => mpp.id !== mppId);
            saveDB();
            calculateAndRenderPriceAnalysis();
            renderProjectMaterialsList();
        }
    });
    
    document.body.addEventListener('change', (e) => {
        if (e.target.dataset.action === 'update-commission') {
            state.activeProject.commission = parseFloat(e.target.value) || 0;
            saveDB();
            calculateAndRenderPriceAnalysis();
        }
    });

    // --- Event Listeners Iniciales ---
    loginBtn.addEventListener('click', () => {
        navigateTo('main-screen');
        renderProjectList();
        renderProfile();
    });

    navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            navTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const targetViewId = tab.dataset.target;
            state.activeTab = targetViewId;
            document.querySelectorAll('#main-content > div').forEach(view => {
                view.style.display = view.id === targetViewId ? 'block' : 'none';
            });
            if (targetViewId === 'project-list-view') renderProjectList();
            if (targetViewId === 'material-list-view') renderMaterialList();
            fab.style.display = targetViewId === 'profile-view' ? 'none' : 'block';
        });
    });

    fab.addEventListener('click', () => {
        if (state.activeTab === 'project-list-view') showProjectForm('new');
        else if (state.activeTab === 'material-list-view') showMaterialForm('new');
    });

    saveProfileBtn.addEventListener('click', () => {
        db.user.costPerHour = parseFloat(document.getElementById('user-cost-hour').value) || 0;
        db.user.desiredProfitFixed = parseFloat(document.getElementById('user-profit-fixed').value) || 0;
        db.user.indirectCostsPercentage = parseFloat(document.getElementById('user-indirect-costs').value) || 0;
        saveDB();
        alert('Perfil guardado correctamente.');
    });

    deleteMaterialBtn.addEventListener('click', () => {
        if (confirm('¿Estás seguro? Se eliminará de todos los proyectos.')) {
            db.materials = db.materials.filter(m => m.id !== state.editingId);
            db.materialsPerProject = db.materialsPerProject.filter(mpp => mpp.materialId !== state.editingId);
            saveDB();
            goBackToMain();
            document.querySelector('.nav-tab[data-target="material-list-view"]').click();
        }
    });
    
    document.getElementById('amp-material-select').addEventListener('change', (e) => {
        const material = db.materials.find(m => m.id === parseInt(e.target.value));
        document.getElementById('amp-unit-display').innerText = material ? material.unit : '';
    });

    // --- Utilidades ---
    function formatCurrency(value) {
        return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value);
    }
});