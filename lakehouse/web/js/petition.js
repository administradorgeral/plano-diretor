/* ==========================================================================
   6. PETITION.JS — Manifesto Cidadão "Crescer exige responsabilidade!"
      • Versão 2 — Publicada em 01/12/2026 (PLCs nº 3/2026-E e nº 4/2026-E)
      • Preservação integral das adesões anteriores como "adesão anterior à revisão (v1)"
      • Contador da Versão 2 começa em ZERO (0) com registro de data e versão exata
      • Conferência de dígitos de CPF (Módulo-11), Hash SHA-256 e conformidade LGPD
      • Cópia pública / impressão com Nota de Esclarecimento e sem dados pessoais identificáveis
   ========================================================================== */

window.AppPetition = {
    signatures: [],
    remoteSignatures: [],
    remoteGlobalCount: 0,
    lastReceipt: null,
    currentFilter: '',
    activeSigTab: 'v2',

    getManifestMeta: function () {
        const cfg = (window.AppConfig && window.AppConfig.PETITION) || {};
        return {
            version: cfg.VERSION || 'v2',
            versionDate: cfg.VERSION_DATE || '2026-12-01',
            versionDateBr: cfg.VERSION_DATE_BR || '01/12/2026',
            versionLabel: cfg.VERSION_LABEL || 'Versão 2 (01/12/2026)',
            storageKey: cfg.STORAGE_KEY || 'srq_plano_diretor_peticao_v2_20261201'
        };
    },

    // Identifica se um registro pertence explicitamente à Versão 2 (publicada em 01/12/2026)
    isV2Signature: function (sig) {
        if (!sig) return false;
        if (sig.version === 'v2' || sig.manifestVersion === 'v2') return true;
        if (sig.protocol && String(sig.protocol).toUpperCase().includes('-V2-')) return true;
        return false;
    },

    init: function () {
        this.loadFromStorage();
        this.updateAllCounters(false);
        this.bindEvents();
        this.syncWithRemoteWebhook();
        this.setupRealTimeSync();
        this.setupLiveActivityTicker();
    },

    loadFromStorage: function () {
        try {
            const meta = this.getManifestMeta();
            let loadedSigs = [];

            const rawCurrent = localStorage.getItem(meta.storageKey);
            if (rawCurrent) {
                try {
                    const parsed = JSON.parse(rawCurrent);
                    if (Array.isArray(parsed.signatures)) {
                        loadedSigs = parsed.signatures.filter(s => s && this.isV2Signature(s));
                    }
                    if (Array.isArray(parsed.remoteSignatures) && parsed.remoteSignatures.length > 0) {
                        this.remoteSignatures = parsed.remoteSignatures;
                    }
                } catch (eCurrent) { }
            }

            // Limpa chaves legadas de demonstração se existirem
            const legacyKeys = ['srq_plano_diretor_peticao_v1', 'srq_plano_diretor_peticao'];
            legacyKeys.forEach(lk => {
                try { localStorage.removeItem(lk); } catch (e) { }
            });

            this.signatures = loadedSigs;
            this.remoteGlobalCount = this.getV2Signatures().length;
            this.saveToStorage();
        } catch (e) {
            this.signatures = [];
            this.remoteGlobalCount = 0;
        }
    },

    saveToStorage: function () {
        try {
            const meta = this.getManifestMeta();
            localStorage.setItem(meta.storageKey, JSON.stringify({
                version: meta.version,
                versionDate: meta.versionDate,
                signatures: this.signatures,
                remoteSignatures: this.remoteSignatures,
                v2Count: this.getV2Signatures().length,
                v1Count: this.getV1Signatures().length,
                updatedAt: new Date().toISOString()
            }));
        } catch (e) { }
    },

    // Retorna todas as assinaturas (v1 + v2) com marcação clara de versão
    getAllAuditSignatures: function () {
        const combined = [];
        const seenKeys = new Set();

        const makeKey = (s) => {
            const ver = this.isV2Signature(s) ? 'v2' : 'v1';
            if (s.protocol) return `${ver}::${String(s.protocol).toUpperCase()}`;
            if (s.fullHash) return `${ver}::${s.fullHash}`;
            if (s.hash) return `${ver}::${s.hash}`;
            if (s.name && s.cpfMasked) return `${ver}::${s.name.trim().toLowerCase()}_${s.cpfMasked}`;
            return null;
        };

        if (Array.isArray(this.remoteSignatures) && this.remoteSignatures.length > 0) {
            this.remoteSignatures.forEach((s, idx) => {
                if (!s) return;
                const isV2 = this.isV2Signature(s);
                const num = typeof s.number === 'number' && s.number > 0 ? s.number : (idx + 1);
                const normalized = {
                    ...s,
                    number: num,
                    version: isV2 ? 'v2' : 'v1',
                    versionLabel: isV2 ? (s.versionLabel || 'Versão 2 (01/12/2026)') : 'Adesão anterior à revisão (v1)'
                };
                const key = makeKey(normalized);
                if (!key || !seenKeys.has(key)) {
                    if (key) seenKeys.add(key);
                    combined.push(normalized);
                }
            });
        }

        // Adiciona adesões v2 locais recém-registradas neste aparelho que ainda estejam sincronizando
        if (Array.isArray(this.signatures) && this.signatures.length > 0) {
            this.signatures.forEach((localSig) => {
                if (!localSig || !this.isV2Signature(localSig)) return;
                const key = makeKey(localSig);
                if (!key || !seenKeys.has(key)) {
                    if (key) seenKeys.add(key);
                    combined.push({
                        ...localSig,
                        version: 'v2',
                        versionLabel: localSig.versionLabel || 'Versão 2 (01/12/2026)',
                        number: combined.length + 1
                    });
                }
            });
        }

        return [...combined].sort((a, b) => (b.number || 0) - (a.number || 0));
    },

    // Retorna EXCLUSIVAMENTE adesões expressas à Versão 2 (publicada em 01/12/2026) — começa em ZERO!
    getV2Signatures: function () {
        const all = this.getAllAuditSignatures().filter(s => this.isV2Signature(s));
        // Numera sequencialmente #1..#M na ordem cronológica dentro da Versão 2
        const asc = [...all].sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
        asc.forEach((s, idx) => { s.v2Number = idx + 1; });
        return asc.reverse();
    },

    // Retorna o histórico preservado de adesões anteriores à revisão (v1)
    getV1Signatures: function () {
        return this.getAllAuditSignatures().filter(s => !this.isV2Signature(s));
    },

    // Contador oficial da Versão 2 (começa em 0!)
    getTotalCount: function () {
        return this.getV2Signatures().length;
    },

    // Contador separado do histórico preservado (v1)
    getV1Count: function () {
        return this.getV1Signatures().length;
    },

    // Desativado para v2 (evita somar contador legado da v1)
    syncGlobalCountFromCloud: function () { },

    // Sincroniza assinaturas com o Webhook Serverless (Planilha do Google Sheets)
    syncWithRemoteWebhook: function () {
        const url = window.AppConfig && window.AppConfig.PETITION && window.AppConfig.PETITION.REMOTE_WEBHOOK_URL;
        if (!url) return Promise.resolve(null);
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
        return fetch(url, { cache: 'no-store', signal: controller ? controller.signal : undefined })
            .then(r => r.json())
            .then(data => {
                if (timeoutId) clearTimeout(timeoutId);
                if (data && data.status === 'ok') {
                    if (Array.isArray(data.signatures)) {
                        this.remoteSignatures = data.signatures;
                    }
                    this.remoteGlobalCount = this.getV2Signatures().length;
                    this.saveToStorage();
                    this.updateAllCounters(false);

                    // Atualiza em tempo real o modal do Documento se estiver aberto
                    const publicDocModal = document.getElementById('publicDocModal');
                    if (publicDocModal && publicDocModal.classList.contains('visible')) {
                        const body = document.getElementById('publicDocModalBody');
                        if (body) body.innerHTML = this.buildPublicDocumentHtml(false);
                        if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
                    }

                    // Sincronização Reversa: envia apenas adesões v2 locais que ainda não constam na planilha
                    if (Array.isArray(this.signatures) && this.signatures.length > 0) {
                        const remoteV2Protos = new Set(
                            (this.remoteSignatures || [])
                                .filter(s => this.isV2Signature(s))
                                .map(s => (s.protocol || '').toUpperCase())
                                .filter(Boolean)
                        );
                        this.signatures.forEach(localSig => {
                            if (!this.isV2Signature(localSig)) return;
                            const p = (localSig.protocol || '').toUpperCase();
                            if (p && !remoteV2Protos.has(p)) {
                                this.pushToRemoteWebhook(localSig);
                            }
                        });
                    }
                    return data;
                }
                return null;
            })
            .catch(() => {
                if (timeoutId) clearTimeout(timeoutId);
                return null;
            });
    },

    incrementGlobalCloudCounter: function () { },

    // Algoritmo Oficial Módulo-11 da Receita Federal para Validação de CPF
    validateCPF: function (rawCpf) {
        const cpf = (rawCpf || '').replace(/\D/g, '');
        if (cpf.length !== 11) return false;
        if (/^(\d)\1{10}$/.test(cpf)) return false;

        let sum = 0;
        for (let i = 0; i < 9; i++) {
            sum += parseInt(cpf.charAt(i), 10) * (10 - i);
        }
        let rev = 11 - (sum % 11);
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(cpf.charAt(9), 10)) return false;

        sum = 0;
        for (let i = 0; i < 10; i++) {
            sum += parseInt(cpf.charAt(i), 10) * (11 - i);
        }
        rev = 11 - (sum % 11);
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(cpf.charAt(10), 10)) return false;

        return true;
    },

    formatCPF: function (value) {
        const digits = (value || '').replace(/\D/g, '').slice(0, 11);
        if (digits.length <= 3) return digits;
        if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
        if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
        return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
    },

    maskCPF: function (rawCpf) {
        const d = (rawCpf || '').replace(/\D/g, '');
        if (d.length !== 11) return '***.***.***-**';
        return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
    },

    maskName: function (fullName) {
        if (!fullName) return 'Cidadão';
        const parts = fullName.trim().split(/\s+/).filter(Boolean);
        if (parts.length <= 1) return parts[0] || 'Cidadão';
        const firstName = parts[0];
        const rest = parts.slice(1).map(p => {
            const lower = p.toLowerCase();
            if (['da', 'de', 'do', 'das', 'dos'].includes(lower)) {
                return '***';
            }
            return p[0].toUpperCase() + '***';
        }).join(' ');
        return `${firstName} ${rest}`;
    },

    computeSHA256: async function (text) {
        if (window.crypto && window.crypto.subtle) {
            const encoder = new TextEncoder();
            const data = encoder.encode('SRQ_PD_2026_SALT::' + text);
            const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        }
        let h1 = 0xdeadbeef ^ text.length, h2 = 0x41c6ce57 ^ text.length;
        for (let i = 0, ch; i < text.length; i++) {
            ch = text.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
    },

    getCurrentGoal: function (count) {
        const base = (window.AppConfig && window.AppConfig.PETITION && window.AppConfig.PETITION.BASE_GOAL) || 150;
        const step = (window.AppConfig && window.AppConfig.PETITION && window.AppConfig.PETITION.GOAL_STEP) || 100;
        if (count < base) return base;
        return base + Math.floor((count - base) / step + 1) * step;
    },

    updateAllCounters: function (animate) {
        const count = this.getTotalCount(); // Versão 2 (começa em 0!)
        const v1Count = this.getV1Count();  // Histórico anterior à revisão preservado
        const goal = this.getCurrentGoal(count);
        const pct = count > 0 ? Math.min(100, Math.max(3, Math.round((count / goal) * 100))) : 0;

        document.querySelectorAll('[data-petition-count]').forEach(el => {
            el.textContent = `${count.toLocaleString('pt-BR')}`;
            const pill = el.closest('.petition-counter-pill') || el;
            if (animate && pill) {
                pill.classList.remove('bump');
                void pill.offsetWidth;
                pill.classList.add('bump');
            }
        });

        document.querySelectorAll('[data-v1-count]').forEach(el => {
            el.textContent = `${v1Count.toLocaleString('pt-BR')}`;
        });

        const bigNum = document.getElementById('petitionBigCount');
        if (bigNum) bigNum.textContent = count.toLocaleString('pt-BR');

        const goalLabel = document.getElementById('petitionGoalText');
        if (goalLabel) {
            goalLabel.textContent = `Meta Versão 2: ${goal.toLocaleString('pt-BR')} adesões`;
        }

        const fill = document.getElementById('petitionProgressFill');
        if (fill) fill.style.width = `${pct}%`;

        this.renderRecentSignaturesList(this.currentFilter);

        // Atualização em Tempo Real: se o Documento estiver aberto na tela, atualiza preservando a rolagem
        const publicDocModal = document.getElementById('publicDocModal');
        if (publicDocModal && publicDocModal.classList.contains('visible')) {
            const body = document.getElementById('publicDocModalBody');
            if (body) {
                const prevScroll = body.scrollTop;
                body.innerHTML = this.buildPublicDocumentHtml(false);
                body.scrollTop = prevScroll;
                if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
            }
        }
    },

    renderRecentSignaturesList: function (filterTerm) {
        const container = document.getElementById('recentSignaturesList');
        if (!container) return;

        const tab = this.activeSigTab || 'v2';
        let list = tab === 'v1' ? this.getV1Signatures() : this.getV2Signatures();

        const tabV2 = document.getElementById('tabSigV2');
        const tabV1 = document.getElementById('tabSigV1');
        if (tabV2) tabV2.classList.toggle('active', tab === 'v2');
        if (tabV1) tabV1.classList.toggle('active', tab === 'v1');

        const countHint = document.getElementById('signaturesCountHint');
        const contentWrapper = document.getElementById('signaturesCollapsibleContent');
        const isHidden = contentWrapper ? contentWrapper.style.display === 'none' : container.style.display === 'none';

        if (countHint) {
            countHint.textContent = isHidden ? 'Ver ▾' : 'Recolher ▴';
        }

        if (typeof filterTerm === 'string' && filterTerm.trim()) {
            this.currentFilter = filterTerm.trim().toLowerCase();
            const q = this.currentFilter;
            list = list.filter(sig =>
                (sig.name && sig.name.toLowerCase().includes(q)) ||
                (this.maskName(sig.name).toLowerCase().includes(q)) ||
                (sig.bairro && sig.bairro.toLowerCase().includes(q)) ||
                (sig.vinculo && sig.vinculo.toLowerCase().includes(q)) ||
                (sig.protocol && sig.protocol.toLowerCase().includes(q)) ||
                (sig.comment && sig.comment.toLowerCase().includes(q))
            );
        } else {
            this.currentFilter = '';
        }

        if (list.length === 0) {
            const emptyMsg = this.currentFilter
                ? `Nenhuma adesão encontrada para "<strong>${this.escapeHtml(this.currentFilter)}</strong>".`
                : (tab === 'v2'
                    ? 'Ainda não há adesões registradas à <strong>Versão 2 (publicada em 01/12/2026)</strong>. As adesões anteriores à revisão estão preservadas na aba <strong>Histórico v1</strong>.'
                    : 'Nenhum registro anterior à revisão encontrado.');
            container.innerHTML = `
                <div style="font-size: 12px; color: #94a3b8; padding: 14px 10px; text-align: center; line-height: 1.55;">
                    ${emptyMsg}
                </div>
            `;
            return;
        }

        container.innerHTML = list.map((sig) => {
            const isV2 = this.isV2Signature(sig);
            const num = isV2 ? (sig.v2Number || sig.number) : sig.number;
            const isRecent = this.lastReceipt && (
                (this.lastReceipt.protocol && sig.protocol && this.lastReceipt.protocol === sig.protocol)
            );
            const maskedName = this.maskName(sig.name || 'Cidadão');
            const commentHtml = sig.comment && sig.comment.trim().length > 0
                ? `<div style="font-size: 12.5px; color: #f8fafc; font-style: italic; margin-top: 5px; padding: 6px 10px; background: rgba(15, 23, 42, 0.75); border-left: 3.5px solid #34d399; border-radius: 0 6px 6px 0; line-height: 1.45;">💬 <strong>Relato:</strong> "${this.escapeHtml(sig.comment.trim())}"</div>`
                : '';
            const recentBadge = isRecent
                ? `<span style="background: rgba(52, 211, 153, 0.2); color: #34d399; font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 4px; border: 1px solid rgba(52, 211, 153, 0.4); margin-left: 5px;">Sua Adesão</span>`
                : '';
            const versionBadge = isV2
                ? `<span class="sig-version-badge v2">Versão 2 • 01/12/2026</span>`
                : `<span class="sig-version-badge v1">Adesão anterior à revisão</span>`;
            const dateLabel = sig.timestamp ? new Date(sig.timestamp).toLocaleString('pt-BR') : 'Data não registrada';

            return `
                <div class="signature-item-row${isRecent ? ' recent-highlight' : ''}">
                    <div style="flex: 1; min-width: 200px;">
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <span style="color: ${isV2 ? '#34d399' : '#fbbf24'}; font-weight: 800; font-size: 11px;">#${num}</span>
                            <span class="sig-name">${this.escapeHtml(maskedName)}</span>
                            ${versionBadge}
                            ${recentBadge}
                            <span style="color: #94a3b8; font-size: 11px;"> • ${this.escapeHtml(sig.bairro || 'São Roque')} (${this.escapeHtml(sig.vinculo || 'Morador')})</span>
                        </div>
                        ${commentHtml}
                    </div>
                    <div class="sig-meta" style="text-align: right; flex-shrink: 0;">
                        <div style="color: #94a3b8; font-size: 10px;">${dateLabel}</div>
                    </div>
                </div>
            `;
        }).join('');
    },

    escapeHtml: function (str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    },

    expandSignaturesBox: function () {
        const contentWrapper = document.getElementById('signaturesCollapsibleContent');
        const sigList = document.getElementById('recentSignaturesList');
        const sigChevron = document.getElementById('signaturesChevron');
        const sigHint = document.getElementById('signaturesCountHint');
        const sigBox = document.getElementById('signaturesBox');
        const total = this.getAllAuditSignatures().length;

        if (contentWrapper) contentWrapper.style.display = 'flex';
        else if (sigList) sigList.style.display = 'flex';

        if (sigChevron) sigChevron.style.transform = 'rotate(90deg)';
        if (sigHint) sigHint.textContent = 'Recolher ▴';
        if (sigBox) sigBox.classList.remove('collapsed');
    },

    openModal: function (prefillNeighborhood) {
        const modal = document.getElementById('petitionModal');
        if (!modal) return;

        const streetModal = document.getElementById('streetModal');
        if (streetModal) streetModal.classList.remove('visible');

        const bairroSelect = document.getElementById('petitionBairro');
        const targetBairro = prefillNeighborhood || (window.AppState && window.AppState.currentInspectedNeighborhood);
        if (bairroSelect) {
            bairroSelect.querySelectorAll('.custom-inspected-opt').forEach(el => el.remove());

            if (targetBairro) {
                const options = Array.from(bairroSelect.options);
                const match = options.find(opt =>
                    opt.value.toLowerCase() === targetBairro.toLowerCase() ||
                    targetBairro.toLowerCase().includes(opt.value.toLowerCase()) ||
                    (opt.value.length > 5 && opt.value.toLowerCase().includes(targetBairro.toLowerCase()))
                );
                if (match) {
                    bairroSelect.value = match.value;
                } else {
                    const customOpt = document.createElement('option');
                    customOpt.className = 'custom-inspected-opt';
                    customOpt.value = targetBairro;
                    customOpt.textContent = `📍 ${targetBairro} (Área Inspecionada)`;
                    bairroSelect.insertBefore(customOpt, bairroSelect.options[1] || null);
                    bairroSelect.value = targetBairro;
                }
            } else {
                bairroSelect.value = '';
            }
        }

        this.updateAllCounters(false);

        // Garante o caderno aberto exibindo todas as assinaturas auditáveis transparentemente
        if (this.getAllAuditSignatures().length > 0) {
            this.expandSignaturesBox();
        }

        modal.classList.add('visible');
        if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();

        // Dispara busca imediata da planilha do Google Sheets para garantir dados frescos ao abrir o modal
        this.syncWithRemoteWebhook();
    },

    closeModal: function () {
        const modal = document.getElementById('petitionModal');
        if (modal) modal.classList.remove('visible');
    },

    resetFormForNextSigner: function () {
        const formEl = document.getElementById('petitionForm');
        const successBox = document.getElementById('petitionSuccessBox');
        const errBox = document.getElementById('petitionErrorBox');
        const nameInput = document.getElementById('petitionName');
        const cpfInput = document.getElementById('petitionCpf');
        const commentInput = document.getElementById('petitionComment');
        const cpfHint = document.getElementById('cpfStatusHint');

        if (errBox) errBox.style.display = 'none';
        if (successBox) successBox.classList.remove('visible');
        if (formEl) formEl.style.display = 'flex';

        if (nameInput) { nameInput.value = ''; nameInput.focus(); }
        if (cpfInput) { cpfInput.value = ''; cpfInput.classList.remove('valid', 'invalid'); }
        if (commentInput) commentInput.value = '';
        if (cpfHint) { cpfHint.textContent = ''; cpfHint.className = 'cpf-status-hint'; }
    },

    handleSignSubmit: async function (e) {
        e.preventDefault();
        const errBox = document.getElementById('petitionErrorBox');
        if (errBox) errBox.style.display = 'none';

        const name = (document.getElementById('petitionName').value || '').trim();
        const rawCpf = (document.getElementById('petitionCpf').value || '').trim();
        const bairroEl = document.getElementById('petitionBairro');
        const bairro = (bairroEl ? bairroEl.value : '').trim();
        const vinculo = document.getElementById('petitionVinculo').value || 'Morador(a)';
        const comment = (document.getElementById('petitionComment').value || '').trim();
        const lgpd = document.getElementById('petitionLgpd').checked;

        if (!bairro || bairro === '') {
            this.showError('Por favor, selecione sua Macrozona, Região ou Bairro na lista para validar a assinatura.');
            if (bairroEl) bairroEl.focus();
            return;
        }

        if (name.split(/\s+/).length < 2 || name.length < 5) {
            this.showError('Informe seu nome e sobrenome completos para validade jurídica do Documento Público.');
            document.getElementById('petitionName').focus();
            return;
        }

        if (!this.validateCPF(rawCpf)) {
            this.showError('CPF inválido pelos dígitos verificadores da Receita Federal (Módulo-11). Confira os 11 dígitos.');
            const cpfEl = document.getElementById('petitionCpf');
            if (cpfEl) {
                cpfEl.classList.add('invalid');
                cpfEl.focus();
            }
            return;
        }

        if (!lgpd) {
            this.showError('Marque a confirmação de ciência da Versão 2 e LGPD para registrar sua adesão.');
            return;
        }

        const meta = this.getManifestMeta();
        const cleanCpf = rawCpf.replace(/\D/g, '');
        const fullHash = await this.computeSHA256(cleanCpf);
        const shortHash = fullHash.slice(0, 16);

        // Verifica deduplicação SOMENTE entre adesões à Versão 2 (quem já assinou a v1 pode decidir livremente apoiar a v2!)
        const v2List = this.getV2Signatures();
        const alreadySignedV2 = v2List.find(s =>
            (s.fullHash && s.fullHash === fullHash) ||
            (s.hash && s.hash === shortHash)
        );

        if (alreadySignedV2) {
            this.lastReceipt = alreadySignedV2;
            this.activeSigTab = 'v2';
            this.showSuccessReceipt(alreadySignedV2, true);
            this.expandSignaturesBox();
            return;
        }

        const nowIso = new Date().toISOString();
        const protocolCode = `SRQ-2026-V2-${shortHash.slice(0, 8).toUpperCase()}`;
        const nextV2Number = v2List.length + 1;

        const record = {
            number: nextV2Number,
            v2Number: nextV2Number,
            version: meta.version,
            versionDate: meta.versionDate,
            versionLabel: meta.versionLabel,
            protocol: protocolCode,
            name: name,
            bairro: bairro,
            vinculo: vinculo,
            comment: comment,
            cpfMasked: this.maskCPF(cleanCpf),
            hash: shortHash,
            fullHash: fullHash,
            timestamp: nowIso
        };

        this.signatures.push(record);
        this.remoteGlobalCount = this.getV2Signatures().length;
        this.lastReceipt = record;
        this.activeSigTab = 'v2';
        this.saveToStorage();
        this.updateAllCounters(true);
        this.showSuccessReceipt(record, false);
        this.expandSignaturesBox();
        this.showLiveActivityToast(record, true);

        // Envia ao Webhook Serverless (Planilha do Google Sheets) já carimbado com SRQ-2026-V2- e metadados de versão
        this.pushToRemoteWebhook(record);
    },

    showError: function (msg) {
        const errBox = document.getElementById('petitionErrorBox');
        if (errBox) {
            errBox.textContent = msg;
            errBox.style.display = 'block';
        }
    },

    showSuccessReceipt: function (record, wasDuplicate) {
        const formEl = document.getElementById('petitionForm');
        const successBox = document.getElementById('petitionSuccessBox');
        const receiptEl = document.getElementById('petitionReceiptDetails');
        const titleEl = document.getElementById('petitionSuccessTitle');

        if (formEl) formEl.style.display = 'none';
        if (successBox) successBox.classList.add('visible');

        if (titleEl) {
            titleEl.textContent = wasDuplicate
                ? 'Este CPF já possui adesão registrada à Versão 2 (01/12/2026):'
                : `Adesão #${record.v2Number || this.getTotalCount()} à Versão 2 Registrada!`;
        }

        const dateFormatted = record.timestamp ? new Date(record.timestamp).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR');
        const proto = record.protocol || (record.fullHash ? ('SRQ-2026-V2-' + record.fullHash.slice(0, 8).toUpperCase()) : 'SRQ-2026-V2-OFICIAL');
        const verLabel = record.versionLabel || 'Versão 2 (publicada em 01/12/2026)';

        if (receiptEl) {
            receiptEl.textContent =
                `VERSÃO DO TEXTO ACEITO: ${verLabel}\n` +
                `PROTOCOLO DE REGISTRO: ${proto}\n` +
                `SUBSCRITOR: ${record.name} (CPF: ${record.cpfMasked})\n` +
                `BAIRRO / VÍNCULO: ${record.bairro} • ${record.vinculo}\n` +
                `DATA E HORA: ${dateFormatted}\n` +
                `HASH SHA-256: ${record.fullHash || record.hash}`;
        }
        if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
    },

    pushToRemoteWebhook: function (record) {
        const url = window.AppConfig && window.AppConfig.PETITION && window.AppConfig.PETITION.REMOTE_WEBHOOK_URL;
        if (!url) return;
        fetch(url, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(record)
        }).then(() => {
            setTimeout(() => this.syncWithRemoteWebhook(), 1500);
        }).catch(() => { });
    },

    getShareText: function () {
        const v2Count = this.getTotalCount().toLocaleString('pt-BR');
        const v1Count = this.getV1Count().toLocaleString('pt-BR');
        const url = window.location.href.split('#')[0];
        return `📋 PLANO DIRETOR DE SÃO ROQUE (PLCs 3 e 4/2026-E) — VERSÃO 2 (01/12/2026)\nConferimos as fontes, corrigimos quatro informações e publicamos a Nota de Esclarecimento junto ao texto revisado (preservando o histórico das ${v1Count} adesões anteriores à revisão).\n\nVersão 2 já conta com ${v2Count} adesões. Leia o que mudou, consulte o mapa e decida se deseja apoiar: ${url}`;
    },

    shareWhatsApp: function () {
        const text = this.getShareText();
        const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
    },

    copyTextWithFallback: function (text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).catch(() => this.fallbackCopy(text));
        }
        return Promise.resolve(this.fallbackCopy(text));
    },

    fallbackCopy: function (text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { document.execCommand('copy'); } catch (e) { }
        document.body.removeChild(ta);
    },

    shareNativeOrCopy: function () {
        const text = this.getShareText();
        const btn = document.getElementById('btnCopyPetitionLink');
        this.copyTextWithFallback(text).then(() => {
            if (btn) {
                const orig = btn.innerHTML;
                btn.innerHTML = '<i data-lucide="check" style="width:15px;height:15px;"></i><span>Texto e Link Copiados!</span>';
                if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
                setTimeout(() => { btn.innerHTML = orig; if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); }, 2500);
            }
        });
    },

    // Constrói o HTML Completo do Manifesto Revisado (Versão 2 • 01/12/2026) com Nota de Esclarecimento
    // Cópia pública em conformidade com a LGPD (arts. 6º e 12): omite CPFs, códigos individuais e relatos identificáveis
    buildPublicDocumentHtml: function (standalone) {
        const v2Sigs = this.getV2Signatures();
        const v1Sigs = this.getV1Signatures();
        const v2Count = v2Sigs.length;
        const v1Count = v1Sigs.length;
        const nowStr = new Date().toLocaleString('pt-BR');

        const innerBody = `
            <div class="public-doc-sheet" style="background: #ffffff; color: #0f172a; padding: 24px; border-radius: 12px; font-family: Georgia, 'Times New Roman', serif; line-height: 1.6;">
                <div style="background: #fffbeb; border: 2px solid #d97706; border-radius: 10px; padding: 14px 16px; margin-bottom: 20px; font-family: sans-serif; font-size: 12px; color: #451a03;">
                    <div style="font-weight: 800; font-size: 13px; color: #92400e; text-transform: uppercase; margin-bottom: 6px;">
                        Nota de Esclarecimento — Revisão Documental (01/12/2026)
                    </div>
                    <p style="margin: 0 0 8px 0;">
                        Antes do primeiro protocolo, conferimos as fontes oficiais dos <strong>PLCs nº 3/2026-E (protocolo 9181/2026) e nº 4/2026-E (protocolo 9182/2026)</strong> e corrigimos quatro referências da Versão 1 do manifesto. As adesões registradas anteriormente à revisão permanecem preservadas em histórico separado como <em>"adesões anteriores à revisão (v1)"</em>, vinculadas exclusivamente ao texto original (<a href="manifesto-v1.html" target="_blank" rel="noopener" style="color:#92400e;font-weight:700;">cópia pública da v1 arquivada</a>). O contador desta <strong>Versão 2 (publicada em 01/12/2026)</strong> começou em zero e registra apenas adesões expressas ao texto corrigido, com data e versão exata.
                    </p>
                    <ul style="margin: 0; padding-left: 18px; line-height: 1.5;">
                        <li><strong>1. Água e esgoto:</strong> Retirada a referência ao procedimento MPSP nº 0439.0000192/2025 (que trata de patrimônio público/enriquecimento ilícito no DOESP de 03/07/2025, p. 44) e ao percentual não confirmado de 47,8%. Reconhecido que o PLC 3 (p. 11) já prevê atestado de existência das redes para EIV; pedidos direcionados à capacidade real de atendimento por bairro, demanda adicional e obras necessárias.</li>
                        <li><strong>2. Área rural e impostos:</strong> Esclarecido que os 1.670,71 ha são estimativa do estudo cidadão (2006 vs. proposta 2026), pedindo comparação com o zoneamento legalmente vigente. Retirada a menção incorreta a "três melhoramentos" no CTN (o art. 32, § 1º menciona dois e há outra hipótese no § 2º; exploração rural comprovada pode manter ITR — STJ Tema 174 e Súmula 626). Os 20.000 m² correspondem à Fração Mínima de Parcelamento (INCRA).</li>
                        <li><strong>3. Quatro loteamentos:</strong> Corrigida a referência do art. 36 para o <strong>art. 71, § 1º da LC 40/2006, na redação proposta pelo PLC 4/2026-E, página 36</strong>. Esclarecido que o texto legal e o índice ISZ, sozinhos, não demonstram favorecimento nem inserção integral na APA, mas justificam pedido de comparativo objetivo e razão pública.</li>
                        <li><strong>4. Áreas de risco:</strong> Separadas as bases — 22 áreas da Carta XIII municipal/IPT e 3 setores do arquivo vetorial SGB/CPRM (2023), destacando risco muito alto em Paisagem Colonial/Goianã (Rua Matias de Albuquerque, trecho nº 21). Esclarecido que os 50% de permeabilidade são proposta local (a Lei 12.608/2012 não fixa esse percentual).</li>
                    </ul>
                </div>

                <h1 style="font-size: 19px; text-align: center; text-transform: uppercase; margin-bottom: 4px; color: #0f172a;">Manifesto Cidadão e Pedido de Esclarecimentos e Revisão — Versão 2</h1>
                <p style="font-size: 13.5px; text-align: center; color: #334155; margin-top: 0; margin-bottom: 18px; font-weight: bold;">
                    "CRESCER EXIGE RESPONSABILIDADE!" • Publicado em 01/12/2026 • Revisão do Plano Diretor de São Roque/SP (PLC nº 3/2026-E — prot. 9181/2026 e PLC nº 4/2026-E — prot. 9182/2026)
                </p>

                <div style="border: 2px solid #0f172a; padding: 12px 16px; background: #f8fafc; margin-bottom: 18px; font-family: sans-serif; font-size: 12px; color: #0f172a;">
                    <strong>DESTINATÁRIOS (COM ENCAMINHAMENTO PRÓPRIO PARA CADA ÓRGÃO):</strong><br>
                    1. <strong>Câmara Municipal da Estância Turística de São Roque/SP</strong> — pedidos legislativos, dados técnicos e justificativa pública antes da votação;<br>
                    2. <strong>Ministério Público do Estado de São Paulo (MPSP) — Comarca de São Roque</strong> — comunicação de fatos localizados para avaliação de providências cabíveis.<br><br>
                    <strong>BASE CONSTITUCIONAL E LEGAL:</strong> Art. 5º, XXXIV, "a" (Direito de Petição), Art. 182 da CF/88, Lei Federal nº 10.257/2001 (Estatuto da Cidade), CTN art. 32 (§§ 1º e 2º), Lei Federal nº 12.608/2012, Lei Estadual nº 11.579/2003 e Lei Federal nº 13.709/2018 (LGPD, arts. 6º e 12).<br>
                    <strong>VERSÃO DO TEXTO:</strong> <strong>Versão 2 (publicada em 01/12/2026)</strong> • Documento gerado em: ${nowStr}.<br>
                    <strong>ADESÕES À VERSÃO 2:</strong> <strong>${v2Count.toLocaleString('pt-BR')} adesão(ões) expressa(s)</strong> (contador iniciado em zero em 01/12/2026) • <strong>Histórico anterior à revisão (v1):</strong> ${v1Count.toLocaleString('pt-BR')} registros preservados em arquivo separado.
                </div>

                <!-- Barra de Navegação Rápida do Documento -->
                <div style="display: flex; gap: 10px; margin-bottom: 22px; flex-wrap: wrap;">
                    <a href="#propostas-emendas" style="background: #2563eb; color: #ffffff; padding: 10px 16px; border-radius: 8px; font-weight: 800; font-size: 13px; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; font-family: sans-serif;">
                        🛡️ Ver os 4 Pontos Revisados (v2)
                    </a>
                    <a href="#caderno-assinaturas" style="background: #059669; color: #ffffff; padding: 10px 16px; border-radius: 8px; font-weight: 800; font-size: 13px; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; font-family: sans-serif;">
                        📊 Ver Registro Quantitativo e LGPD (v2: ${v2Count} | v1: ${v1Count}) ▾
                    </a>
                </div>

                <h3 id="propostas-emendas" style="font-size: 15px; text-transform: uppercase; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-top: 20px; font-family: sans-serif; letter-spacing: 0.5px;">
                    I. Quatro Pontos Revisados e Pedidos Objetivos antes da Votação (Versão 2 — 01/12/2026)
                </h3>

                <div style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 22px;">
                    <!-- 1. Água e esgoto -->
                    <div style="border-left: 4px solid #2563eb; background: #f8fafc; padding: 12px 14px; border-radius: 0 8px 8px 0; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
                        <h4 style="font-size: 13px; margin: 0 0 6px 0; color: #1e3a8a; text-transform: uppercase; font-family: sans-serif; font-weight: 800;">
                            1. Água e Esgoto: Capacidade Real por Bairro, Demanda Adicional e Obras Necessárias
                        </h4>
                        <p style="font-size: 12px; margin: 0 0 8px 0; color: #334155; line-height: 1.55;">
                            <strong>Contexto verificado:</strong> O acervo oficial aponta defasagem histórica no esgotamento sanitário — no SNIS (2022), 39.581 de 79.484 habitantes (49,8%) contavam com coleta de esgoto; no relatório da ARSESP (2020, p. 6), a cobertura com coleta era de 71,5% ante meta contratual de 90%. O PLC 3/2026-E (p. 11) já exige atestado de existência das redes e diretrizes da concessionária para o Estudo de Impacto de Vizinhança (EIV). Contudo, a simples existência de tubulação na rua não informa quanta demanda adicional a rede e as estações conseguem atender.
                        </p>
                        <div style="background: #eff6ff; border: 1.5px solid #93c5fd; border-radius: 6px; padding: 10px 12px; font-family: sans-serif; font-size: 11.5px; color: #1e40af; line-height: 1.5;">
                            <strong>🛡️ PEDIDO E PROPOSTA (Versão 2):</strong><br>
                            Solicitamos a publicação da capacidade disponível de água e esgoto por bairro, da demanda adicional estimada para os novos índices urbanísticos e das obras necessárias de ampliação. Propomos distinguir formalmente em lei a <strong>comprovação de viabilidade técnica</strong> (antes da aprovação do projeto) da <strong>comprovação de ligação e funcionamento efetivo</strong> das redes e tratamento (antes da ocupação / habite-se).
                        </div>
                    </div>

                    <!-- 2. Área rural e IPTU -->
                    <div style="border-left: 4px solid #16a34a; background: #f8fafc; padding: 12px 14px; border-radius: 0 8px 8px 0; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
                        <h4 style="font-size: 13px; margin: 0 0 6px 0; color: #14532d; text-transform: uppercase; font-family: sans-serif; font-weight: 800;">
                            2. Área Rural, Comparativo com o Zoneamento Vigente e Efeitos sobre ITR e IPTU
                        </h4>
                        <p style="font-size: 12px; margin: 0 0 8px 0; color: #334155; line-height: 1.55;">
                            <strong>Contexto verificado:</strong> A diferença de <strong>1.670,71 hectares</strong> (-12,7%) corresponde ao cálculo cidadão comparando o mapa de 2006 com a proposta de 2026. Para saber quantos hectares a votação efetivamente retira da zona rural, é indispensável comparar os PLCs com o <strong>zoneamento legalmente vigente</strong> (incluindo leis posteriores a 2006). Quanto à tributação, o efeito entre ITR e IPTU não é automático para toda propriedade: depende do CTN (art. 32, §§ 1º e 2º) e da destinação econômica do imóvel — a exploração rural comprovada pode manter a incidência de ITR mesmo dentro da zona urbana (STJ, Tema 174 e Súmula 626). Em São Roque, os 20.000 m² correspondem à Fração Mínima de Parcelamento registrada pelo INCRA.
                        </p>
                        <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 6px; padding: 10px 12px; font-family: sans-serif; font-size: 11.5px; color: #166534; line-height: 1.5;">
                            <strong>🛡️ PEDIDO E PROPOSTA (Versão 2):</strong><br>
                            Defendemos a manutenção da zona rural e solicitamos: (a) mapa oficial das áreas que efetivamente mudam frente ao zoneamento legalmente vigente; (b) identificação das propriedades rurais produtivas atingidas; e (c) nota técnica explicando os efeitos tributários (ITR/IPTU) e os procedimentos de resguardo para produtores e chacareiros.
                        </div>
                    </div>

                    <!-- 3. Quatro loteamentos -->
                    <div style="border-left: 4px solid #ea580c; background: #f8fafc; padding: 12px 14px; border-radius: 0 8px 8px 0; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
                        <h4 style="font-size: 13px; margin: 0 0 6px 0; color: #7c2d12; text-transform: uppercase; font-family: sans-serif; font-weight: 800;">
                            3. Quatro Loteamentos (Art. 71, § 1º — PLC 4, p. 36) e Critérios Transparentes
                        </h4>
                        <p style="font-size: 12px; margin: 0 0 8px 0; color: #334155; line-height: 1.55;">
                            <strong>Contexto verificado:</strong> O <strong>art. 71, § 1º da LC 40/2006, na redação proposta pelo PLC 4/2026-E (página 36)</strong>, remete o tamanho mínimo dos lotes de <em>Planalto Verde</em>, <em>Parque Taxaquara</em>, <em>Chácaras Primavera</em> e <em>Patrimônio do Carmo</em> ao contrato padrão ou ao registro imobiliário. O dispositivo e o índice de contraste calculado pelo site (ISZ), sozinhos, não demonstram favorecimento nem que os quatro loteamentos estejam integralmente na APA, mas justificam pedido objetivo de explicações antes do voto.
                        </p>
                        <div style="background: #fff7ed; border: 1.5px solid #fdba74; border-radius: 6px; padding: 10px 12px; font-family: sans-serif; font-size: 11.5px; color: #9a3412; line-height: 1.5;">
                            <strong>🛡️ PEDIDO E PROPOSTA (Versão 2):</strong><br>
                            Solicitamos quadro comparativo oficial informando, antes da votação: (1) qual seria o lote mínimo pela regra geral; (2) qual passa a valer em cada um dos quatro loteamentos; (3) quem pode ser beneficiado pela diferença; e (4) qual razão pública e tratamento conferido a áreas semelhantes justificam a exceção. Propomos ainda critérios objetivos, publicação prévia dos estudos técnicos (EIV, estudos ambientais e hidrológicos) e audiência pública para alterações de zoneamento.
                        </div>
                    </div>

                    <!-- 4. Áreas de risco -->
                    <div style="border-left: 4px solid #dc2626; background: #f8fafc; padding: 12px 14px; border-radius: 0 8px 8px 0; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
                        <h4 style="font-size: 13px; margin: 0 0 6px 0; color: #7f1d1d; text-transform: uppercase; font-family: sans-serif; font-weight: 800;">
                            4. Enchentes, Encostas e Áreas de Risco (Carta XIII / IPT &amp; SGB 2023)
                        </h4>
                        <p style="font-size: 12px; margin: 0 0 8px 0; color: #334155; line-height: 1.55;">
                            <strong>Contexto verificado:</strong> A Carta XIII municipal / levantamento do IPT apresenta 22 áreas prioritárias (sem R4 naquele recorte), enquanto o arquivo vetorial do Serviço Geológico do Brasil (SGB/CPRM, 2023) examinado contém 3 setores — destacando o setor de <strong>risco muito alto por movimento de massa em Paisagem Colonial / Goianã (Rua Matias de Albuquerque, estimativa de 46 imóveis e 230 pessoas)</strong>, sobreposto à zona residencial proposta no trecho nº 21. A Lei Federal nº 12.608/2012 não fixa 50% de permeabilidade — esse patamar consta abaixo como proposta local condicionada a justificativa técnica.
                        </p>
                        <div style="background: #fef2f2; border: 1.5px solid #fca5a5; border-radius: 6px; padding: 10px 12px; font-family: sans-serif; font-size: 11.5px; color: #991b1b; line-height: 1.5;">
                            <strong>🛡️ PEDIDO E PROPOSTA (Versão 2):</strong><br>
                            Solicitamos que a Prefeitura apresente o comparativo entre a Carta XIII e o mapeamento SGB/CPRM 2023, mostre o setor de Paisagem Colonial/Goianã no mapa, informe qual ocupação já é permitida, delimite a bacia de contribuição das águas pluviais a montante e indique expressamente qual regra protege as famílias em cada trecho — avaliando a adoção local de taxa mínima de permeabilidade de 50% e dispositivos de contenção pluvial mediante justificativa técnica.
                        </div>
                    </div>
                </div>

                <h3 id="caderno-assinaturas" style="font-size: 15px; text-transform: uppercase; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-top: 28px; font-family: sans-serif; letter-spacing: 0.5px; color: #0f172a;">
                    II. Registro Quantitativo de Adesões e Proteção de Dados (LGPD — Lei nº 13.709/2018, arts. 6º e 12)
                </h3>
                <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; font-family: sans-serif; font-size: 12px; color: #1e293b; line-height: 1.6;">
                    <p style="margin: 0 0 10px 0;">
                        <strong>• Adesões expressas à Versão 2 (publicada em 01/12/2026):</strong> <strong>${v2Count.toLocaleString('pt-BR')}</strong> registro(s), colhido(s) após a publicação da Nota de Esclarecimento com registro individual de data, hora e versão exata do texto apresentado.
                    </p>
                    <p style="margin: 0 0 10px 0;">
                        <strong>• Histórico de adesões anteriores à revisão (Versão 1):</strong> <strong>${v1Count.toLocaleString('pt-BR')}</strong> registro(s) preservado(s) separadamente e vinculado(s) exclusivamente ao <a href="manifesto-v1.html" target="_blank" rel="noopener" style="color:#0f172a;font-weight:700;">texto original da mobilização (v1)</a>. Nenhuma adesão da Versão 1 foi transferida automaticamente para a Versão 2.
                    </p>
                    <p style="margin: 0; color: #475569;">
                        <strong>Proteção de dados na cópia pública:</strong> Em observância aos arts. 6º e 12 da LGPD (Lei nº 13.709/2018), esta cópia destinada à consulta pública e impressão <strong>omite CPFs, códigos individuais e relatos identificáveis</strong>. Caso a Câmara Municipal ou o Ministério Público necessite conferir o caderno de registros, solicitamos orientação sobre o canal adequado para entrega protegida desses dados.
                    </p>
                </div>
            </div>
        `;

        if (!standalone) return innerBody;

        return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Manifesto Versão 2 (01/12/2026) &amp; Nota de Esclarecimento • Plano Diretor de São Roque/SP</title>
    <style>
        body { background: #f1f5f9; margin: 24px; font-family: sans-serif; }
        @media print {
            body { background: #fff; margin: 0; padding: 12mm; }
            .public-doc-sheet { padding: 0 !important; }
            a { text-decoration: none !important; color: inherit !important; }
            tr, div { page-break-inside: avoid; }
        }
    </style>
</head>
<body>${innerBody}</body>
</html>`;
    },

    openPublicDocumentModal: function () {
        const modal = document.getElementById('publicDocModal');
        const body = document.getElementById('publicDocModalBody');
        if (!modal || !body) return;

        body.innerHTML = this.buildPublicDocumentHtml(false);
        modal.classList.add('visible');
        if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();

        // Dispara busca imediata da planilha do Google Sheets para garantir dados frescos ao abrir o modal
        this.syncWithRemoteWebhook();
    },

    printPublicDocument: async function (triggerBtn) {
        const btn = triggerBtn || document.getElementById('btnPrintPublicDoc');
        let origContent = null;
        if (btn) {
            origContent = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span style="display:inline-flex;align-items:center;gap:6px;"><span class="pulse-dot"></span> Sincronizando...</span>';
        }

        try {
            await this.syncWithRemoteWebhook();
        } catch (e) { }
        finally {
            if (btn && origContent) {
                btn.disabled = false;
                btn.innerHTML = origContent;
                if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
            }
        }

        const html = this.buildPublicDocumentHtml(true);
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(html);
        doc.close();

        setTimeout(() => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
            setTimeout(() => document.body.removeChild(iframe), 2500);
        }, 400);
    },

    downloadPublicDocumentHtml: async function (triggerBtn) {
        const btn = triggerBtn || document.getElementById('btnDownloadDocHtml');
        let origContent = null;
        if (btn) {
            origContent = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span style="display:inline-flex;align-items:center;gap:6px;"><span class="pulse-dot"></span> Atualizando...</span>';
        }

        try {
            await this.syncWithRemoteWebhook();
        } catch (e) { }
        finally {
            if (btn && origContent) {
                btn.disabled = false;
                btn.innerHTML = origContent;
                if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
            }
        }

        const html = this.buildPublicDocumentHtml(true);
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const now = new Date();
        const timeTag = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}h${String(now.getMinutes()).padStart(2, '0')}`;
        a.download = `Documento_Publico_Peticao_Plano_Diretor_Sao_Roque_${timeTag}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
    },

    downloadSignaturesCsv: async function (triggerBtn) {
        const btn = triggerBtn || document.getElementById('btnDownloadCsvDoc') || document.getElementById('btnDownloadCsv');
        let origContent = null;
        if (btn) {
            origContent = btn.innerHTML;
            btn.disabled = true;
            btn.style.opacity = '0.75';
            btn.innerHTML = '<span style="display:inline-flex;align-items:center;gap:6px;"><span class="pulse-dot"></span> Sincronizando dados ao vivo da planilha...</span>';
        }

        try {
            // Garante recuperação direta e em tempo real da planilha do Google antes de gerar o CSV
            await this.syncWithRemoteWebhook();
        } catch (e) {
            console.warn('Erro ao atualizar webhook remoto antes do download:', e);
        } finally {
            if (btn && origContent) {
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.innerHTML = origContent;
                if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
            }
        }

        const allSigs = this.getAllAuditSignatures();
        const sigs = [...allSigs].sort((a, b) => (a.number || 0) - (b.number || 0));
        const header = ['N_Sequencial', 'Protocolo', 'Nome_Completo', 'Bairro', 'Vinculo', 'CPF_Mascarado_LGPD', 'Hash_SHA256', 'Relato_Impacto', 'Data_Hora_ISO'];
        const rows = sigs.map(s => {
            const proto = s.protocol || (s.fullHash ? ('SRQ-2026-' + s.fullHash.slice(0, 8).toUpperCase()) : (s.hash ? ('SRQ-2026-' + s.hash.slice(0, 8).toUpperCase()) : 'SRQ-2026-OFICIAL'));
            const dateStr = s.timestamp ? (new Date(s.timestamp).toISOString()) : '';
            return [
                s.number || '',
                proto,
                `"${(s.name || '').replace(/"/g, '""')}"`,
                `"${(s.bairro || '').replace(/"/g, '""')}"`,
                `"${(s.vinculo || '').replace(/"/g, '""')}"`,
                s.cpfMasked || '',
                s.fullHash || s.hash || '',
                `"${(s.comment || '').replace(/"/g, '""')}"`,
                dateStr
            ];
        });
        const csvContent = '\uFEFF' + [header.join(';'), ...rows.map(r => r.join(';'))].join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const now = new Date();
        const timeTag = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}h${String(now.getMinutes()).padStart(2, '0')}`;
        a.download = `Assinaturas_Peticao_Plano_Diretor_Sao_Roque_${timeTag}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
    },

    bindEvents: function () {
        const cpfInput = document.getElementById('petitionCpf');
        const cpfHint = document.getElementById('cpfStatusHint');

        if (cpfInput) {
            cpfInput.addEventListener('input', () => {
                cpfInput.value = this.formatCPF(cpfInput.value);
                const clean = cpfInput.value.replace(/\D/g, '');
                if (clean.length === 0) {
                    cpfInput.classList.remove('valid', 'invalid');
                    if (cpfHint) { cpfHint.textContent = ''; cpfHint.className = 'cpf-status-hint'; }
                } else if (clean.length === 11) {
                    if (this.validateCPF(clean)) {
                        cpfInput.classList.add('valid');
                        cpfInput.classList.remove('invalid');
                        if (cpfHint) { cpfHint.textContent = '✓ CPF Válido'; cpfHint.className = 'cpf-status-hint ok'; }
                    } else {
                        cpfInput.classList.add('invalid');
                        cpfInput.classList.remove('valid');
                        if (cpfHint) { cpfHint.textContent = '✗ CPF Inválido'; cpfHint.className = 'cpf-status-hint err'; }
                    }
                } else {
                    cpfInput.classList.remove('valid', 'invalid');
                    if (cpfHint) { cpfHint.textContent = `${clean.length}/11 dígitos`; cpfHint.className = 'cpf-status-hint'; }
                }
            });
        }

        const form = document.getElementById('petitionForm');
        if (form) form.addEventListener('submit', (e) => this.handleSignSubmit(e));

        const btnTopPetition = document.getElementById('btnTopPetition');
        if (btnTopPetition) btnTopPetition.addEventListener('click', () => this.openModal());

        const btnModalPetition = document.getElementById('btnModalPetition');
        if (btnModalPetition) btnModalPetition.addEventListener('click', () => this.openModal());

        const btnClosePetition = document.getElementById('btnClosePetitionModal');
        if (btnClosePetition) btnClosePetition.addEventListener('click', () => this.closeModal());

        const btnBackToMap = document.getElementById('btnBackToMapFromPetition');
        if (btnBackToMap) btnBackToMap.addEventListener('click', () => this.closeModal());

        const petitionModal = document.getElementById('petitionModal');
        if (petitionModal) {
            petitionModal.addEventListener('click', (e) => {
                if (e.target === petitionModal) this.closeModal();
            });
        }

        const btnShareWa = document.getElementById('btnShareWhatsApp');
        if (btnShareWa) btnShareWa.addEventListener('click', () => this.shareWhatsApp());

        const btnCopy = document.getElementById('btnCopyPetitionLink');
        if (btnCopy) btnCopy.addEventListener('click', () => this.shareNativeOrCopy());

        const btnSignAnother = document.getElementById('btnSignAnotherCpf');
        if (btnSignAnother) btnSignAnother.addEventListener('click', () => this.resetFormForNextSigner());

        const btnOpenDoc = document.getElementById('btnOpenPublicDoc');
        if (btnOpenDoc) btnOpenDoc.addEventListener('click', () => this.openPublicDocumentModal());

        const btnFooterDoc = document.getElementById('btnFooterPublicDoc');
        if (btnFooterDoc) btnFooterDoc.addEventListener('click', () => this.openPublicDocumentModal());

        // Eventos de Exportação de CSV (pelo ID e por delegação de classe .btn-export-csv)
        // Atalho para pular direto ao Caderno de Assinaturas e Relatos
        const btnJump = document.getElementById('btnJumpToSignatures');
        if (btnJump) {
            btnJump.addEventListener('click', () => {
                this.expandSignaturesBox();
                const target = document.getElementById('signaturesBox');
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    target.style.boxShadow = '0 0 20px rgba(52, 211, 153, 0.4)';
                    setTimeout(() => { target.style.boxShadow = ''; }, 2000);
                }
            });
        }

        // Alternador de Colapso do Caderno de Assinaturas
        const toggleBtn = document.getElementById('signaturesTitleToggle');
        const contentWrapper = document.getElementById('signaturesCollapsibleContent');
        const sigList = document.getElementById('recentSignaturesList');
        const sigChevron = document.getElementById('signaturesChevron');
        const sigHint = document.getElementById('signaturesCountHint');
        const sigBox = document.getElementById('signaturesBox');

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                const targetEl = contentWrapper || sigList;
                if (!targetEl) return;
                const isHidden = targetEl.style.display === 'none';
                targetEl.style.display = isHidden ? 'flex' : 'none';
                if (sigChevron) {
                    sigChevron.style.transform = isHidden ? 'rotate(90deg)' : 'rotate(0deg)';
                }
                if (sigBox) {
                    sigBox.classList.toggle('collapsed', !isHidden);
                }
                if (sigHint) {
                    sigHint.textContent = isHidden ? 'Recolher ▴' : 'Ver ▾';
                }
            });
        }

        // Abas do Registro de Adesões (Versão 2 vs. Histórico v1)
        const tabSigV2 = document.getElementById('tabSigV2');
        const tabSigV1 = document.getElementById('tabSigV1');
        if (tabSigV2) {
            tabSigV2.addEventListener('click', () => {
                this.activeSigTab = 'v2';
                this.renderRecentSignaturesList(this.currentFilter);
            });
        }
        if (tabSigV1) {
            tabSigV1.addEventListener('click', () => {
                this.activeSigTab = 'v1';
                this.renderRecentSignaturesList(this.currentFilter);
            });
        }

        // Campo de Busca / Filtro no Caderno de Assinaturas
        const searchInput = document.getElementById('sigSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.renderRecentSignaturesList(e.target.value);
            });
        }

        // Controles do Modal do Documento Público
        const publicDocModal = document.getElementById('publicDocModal');
        const btnClosePublicDoc = document.getElementById('btnClosePublicDocModal');
        const btnClosePublicDocFooter = document.getElementById('btnClosePublicDocFooter');
        const btnPrintPublicDoc = document.getElementById('btnPrintPublicDoc');

        if (btnClosePublicDoc && publicDocModal) {
            btnClosePublicDoc.addEventListener('click', () => publicDocModal.classList.remove('visible'));
        }
        if (btnClosePublicDocFooter && publicDocModal) {
            btnClosePublicDocFooter.addEventListener('click', () => publicDocModal.classList.remove('visible'));
        }
        if (publicDocModal) {
            publicDocModal.addEventListener('click', (e) => {
                if (e.target === publicDocModal) publicDocModal.classList.remove('visible');
            });
        }
        if (btnPrintPublicDoc) {
            btnPrintPublicDoc.addEventListener('click', (e) => this.printPublicDocument(e.currentTarget));
        }
    },

    // ==========================================================================
    // SINCRONIZAÇÃO EM TEMPO REAL & ATIVIDADE AO VIVO ("Gente assinando a todo instante")
    // ==========================================================================
    setupRealTimeSync: function () {
        // 1. Sincronização automática entre abas/janelas do mesmo navegador
        if (typeof window !== 'undefined' && window.addEventListener) {
            window.addEventListener('storage', (e) => {
                const currentKey = (window.AppConfig && window.AppConfig.PETITION && window.AppConfig.PETITION.STORAGE_KEY) || 'srq_plano_diretor_peticao_v2_20261201';
                if (!e.key || e.key === currentKey) {
                    const prevCount = this.getTotalCount();
                    this.loadFromStorage();
                    const newCount = this.getTotalCount();
                    this.updateAllCounters(newCount > prevCount);
                    if (newCount > prevCount && this.signatures.length > 0) {
                        const latest = this.signatures[this.signatures.length - 1];
                        if (latest) this.showLiveActivityToast(latest, true);
                    }
                }
            });
        }

        // 2. Polling contínuo e silencioso a cada 12 segundos (captura novas adesões em tempo real)
        if (!this._livePollInterval) {
            this._livePollInterval = setInterval(() => {
                const prevV2 = this.getTotalCount();
                this.loadFromStorage();
                const newV2 = this.getTotalCount();
                if (newV2 !== prevV2) {
                    this.updateAllCounters(true);
                }
                this.syncWithRemoteWebhook();
            }, 12000);
        }
    },

    setupLiveActivityTicker: function () {
        if (typeof document === 'undefined' || !document.createElement) return;
        let toastEl = document.getElementById('petitionLiveToast');
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.id = 'petitionLiveToast';
            toastEl.className = 'petition-live-toast';
            toastEl.innerHTML = `
                <div class="petition-live-toast-icon">
                    <i data-lucide="pen-tool" style="width: 17px; height: 17px;"></i>
                </div>
                <div class="petition-live-toast-content">
                    <div class="petition-live-toast-header">
                        <span style="display:flex; align-items:center; gap:5px;"><span class="pulse-dot"></span> <span id="petitionLiveToastStatus">Ao Vivo • Nova Assinatura</span></span>
                        <span id="petitionLiveToastTime" style="color: #94a3b8; font-weight: normal; font-size: 10px;">agora</span>
                    </div>
                    <div class="petition-live-toast-body" id="petitionLiveToastBody">
                        Carregando mobilização popular...
                    </div>
                </div>
                <button type="button" class="petition-live-toast-close" id="btnPetitionLiveToastClose" aria-label="Fechar">&times;</button>
            `;
            document.body.appendChild(toastEl);
            if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();

            const closeBtn = document.getElementById('btnPetitionLiveToastClose');
            if (closeBtn) {
                closeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    toastEl.classList.remove('visible');
                    this._toastSuppressedUntil = Date.now() + 60000; // Silencia por 60s se fechar
                });
            }

            toastEl.addEventListener('click', () => {
                this.openModal();
            });
        }

        // Rotação dinâmica elegante com intervalo estendido (15 segundos)
        if (!this._liveToastInterval) {
            let lastIdx = -1;
            this._liveToastInterval = setInterval(() => {
                if (this._toastSuppressedUntil && Date.now() < this._toastSuppressedUntil) return;
                const modal = document.getElementById('petitionModal');
                const publicModal = document.getElementById('publicDocModal');
                if ((modal && modal.classList.contains('visible')) || (publicModal && publicModal.classList.contains('visible'))) {
                    return;
                }

                // Exibe no toast ao vivo APENAS adesões da Versão 2 (para não atribuir adesões v1 ao texto corrigido)
                const sigs = this.getV2Signatures();
                if (!sigs || sigs.length === 0) return;

                // Prioriza adesões da v2 que tenham relatos dos moradores
                const withComments = sigs.filter(s => s.comment && s.comment.trim() && s.comment.trim() !== '—');
                const pool = withComments.length >= 3 ? withComments : sigs;

                const poolSize = Math.min(pool.length, 25);
                let nextIdx = Math.floor(Math.random() * poolSize);
                if (nextIdx === lastIdx && poolSize > 1) {
                    nextIdx = (nextIdx + 1) % poolSize;
                }
                lastIdx = nextIdx;
                const sig = pool[nextIdx];
                if (sig) {
                    this.showLiveActivityToast(sig, false);
                }
            }, 15000);
        }
    },

    showLiveActivityToast: function (sig, isImmediate) {
        const toastEl = document.getElementById('petitionLiveToast');
        if (!toastEl) return;

        const bodyEl = document.getElementById('petitionLiveToastBody');
        const timeEl = document.getElementById('petitionLiveToastTime');
        const statusEl = document.getElementById('petitionLiveToastStatus');

        const isV2 = this.isV2Signature(sig);
        const maskedName = this.maskName(sig.name || 'Cidadão de São Roque');
        const bairro = sig.bairro || 'São Roque';
        const vinculo = sig.vinculo || 'Morador';
        const commentText = (sig.comment || '').trim();
        const hasComment = commentText.length > 0 && commentText !== '—';

        if (statusEl) {
            if (!isV2) {
                statusEl.textContent = 'Histórico v1 • Adesão anterior à revisão';
            } else if (isImmediate) {
                statusEl.textContent = hasComment ? 'Versão 2 • Adesão com Relato!' : 'Versão 2 • Adesão Registrada!';
            } else if (hasComment) {
                statusEl.textContent = 'Versão 2 • Relato de Morador';
            } else {
                statusEl.textContent = 'Versão 2 (01/12/2026) • Mobilização';
            }
        }
        if (timeEl) {
            timeEl.textContent = isImmediate ? 'há instantes' : (sig.v2Number ? `#${sig.v2Number} (v2)` : 'recente');
        }
        if (bodyEl) {
            if (hasComment) {
                bodyEl.innerHTML = `
                    <div style="font-size: 11.5px; color: #cbd5e1; margin-bottom: 3px; line-height: 1.35;">
                        <strong>${this.escapeHtml(maskedName)}</strong>
                        <span style="color: #94a3b8; font-size: 11px;"> • ${this.escapeHtml(bairro)} (${this.escapeHtml(vinculo)})</span>
                    </div>
                    <div style="font-size: 12px; color: #ecfdf5; font-style: italic; line-height: 1.45; background: rgba(16, 185, 129, 0.15); border-left: 3px solid #34d399; padding: 5px 9px; border-radius: 0 6px 6px 0; margin-top: 3px;">
                        💬 "${this.escapeHtml(commentText)}"
                    </div>
                `;
            } else {
                bodyEl.innerHTML = `
                    <div style="font-size: 12px; color: #e2e8f0; line-height: 1.45;">
                        <strong>${this.escapeHtml(maskedName)}</strong>
                        <span style="color: #94a3b8; font-size: 11px;"> • ${this.escapeHtml(bairro)} (${this.escapeHtml(vinculo)})</span>
                        <div style="color: #6ee7b7; font-size: 11px; margin-top: 2px;">Apoiou a Versão 2 (01/12/2026) do manifesto!</div>
                    </div>
                `;
            }
        }

        toastEl.classList.add('visible');

        // Mais tempo na tela para leitura calma e completa:
        // Se tiver relato do morador: 10.5 segundos; Imediato: 9 segundos; Sem relato: 7.5 segundos
        const displayDuration = hasComment ? 10500 : (isImmediate ? 9000 : 7500);

        if (this._toastTimeout) clearTimeout(this._toastTimeout);
        this._toastTimeout = setTimeout(() => {
            toastEl.classList.remove('visible');
        }, displayDuration);
    }
};
