/* ==========================================================================
   6. PETITION.JS — Registro Público do Protocolo (Coleta de Assinaturas Encerrada)
      • Coleta de assinaturas encerrada em 01/12/2026 após protocolo oficial
      • Exibe a íntegra da Nota Individual de Esclarecimento e do Complemento
        protocolados nos PLCs nº 3/2026-E (9181/2026) e nº 4/2026-E (9182/2026)
      • Zero coleta de CPF, zero chamadas de gravação e conformidade LGPD (arts. 6º e 12)
   ========================================================================== */

window.AppPetition = {
    CLOSED: true,

    init: function () {
        this.bindEvents();
        // Remove eventual toast legado se existir no DOM
        const oldToast = document.getElementById('petitionLiveToast');
        if (oldToast) oldToast.remove();
    },

    openModal: function () {
        const modal = document.getElementById('petitionModal');
        if (!modal) return;

        const streetModal = document.getElementById('streetModal');
        if (streetModal) streetModal.classList.remove('visible');

        modal.classList.add('visible');
        if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
    },

    closeModal: function () {
        const modal = document.getElementById('petitionModal');
        if (modal) modal.classList.remove('visible');
    },

    getShareText: function () {
        const url = window.location.href.split('#')[0];
        return `📋 PLANO DIRETOR DE SÃO ROQUE (PLCs 3 e 4/2026-E) — MANIFESTAÇÃO PROTOCOLADA (01/12/2026)\nA coleta de assinaturas foi encerrada. A Nota Individual de Esclarecimento e o Complemento com os pedidos revisados (água e esgoto, área rural e tributação, quatro loteamentos — art. 71, § 1º — e áreas de risco) já foram protocolados nos processos 9181/2026 e 9182/2026.\n\nLeia a íntegra do texto protocolado e explore o mapa: ${url}`;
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
                setTimeout(() => {
                    btn.innerHTML = orig;
                    if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();
                }, 2500);
            }
        });
    },

    // Constrói o HTML completo da manifestação protocolada em 01/12/2026 (cópia pública conforme LGPD)
    buildPublicDocumentHtml: function (standalone) {
        const innerBody = `
            <div class="public-doc-sheet" style="background: #ffffff; color: #0f172a; padding: 26px; border-radius: 12px; font-family: Georgia, 'Times New Roman', serif; line-height: 1.65;">
                <div style="background: #ecfdf5; border: 2px solid #059669; border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; font-family: sans-serif; font-size: 12px; color: #064e3b;">
                    <strong>STATUS: COLETA DE ASSINATURAS ENCERRADA • MANIFESTAÇÃO PROTOCOLADA EM 01/12/2026</strong><br>
                    Referência legislativa: <strong>PLC 3/2026-E (protocolo 9181/2026)</strong> e <strong>PLC 4/2026-E (protocolo 9182/2026)</strong> — Câmara Municipal da Estância Turística de São Roque/SP.
                </div>

                <h1 style="font-size: 18px; text-align: center; text-transform: uppercase; margin: 0 0 4px 0; color: #0f172a;">
                    Manifesto “Crescer exige responsabilidade!” · Revisão do Plano Diretor de São Roque
                </h1>
                <p style="font-size: 13px; text-align: center; color: #334155; margin: 0 0 18px 0; font-weight: bold;">
                    PLC 3/2026-E (protocolo 9181/2026) e PLC 4/2026-E (protocolo 9182/2026) — Nota individual de esclarecimento
                </p>

                <p style="font-size: 13px; margin: 0 0 14px 0;">
                    Ao conferir as fontes antes do primeiro protocolo, identifiquei referências que precisam de correção. Apresento estes esclarecimentos em meu próprio nome. As adesões já registradas dizem respeito ao texto apresentado a cada pessoa no momento da assinatura. Assumo a responsabilidade por esta nota e pelos pedidos que formulo a seguir.
                </p>

                <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; font-size: 12.5px;">
                    <div style="border-left: 4px solid #2563eb; background: #f8fafc; padding: 10px 14px; border-radius: 0 8px 8px 0;">
                        <strong>1. Água e esgoto.</strong> O procedimento MPSP 0439.0000192/2025 trata de patrimônio público. Retiro essa referência como fundamento do percentual de 47,8%, que não pude confirmar. O PLC 3 já prevê atestado de existência das redes nos casos de estudo de impacto de vizinhança. Peço dados sobre a capacidade de atendimento de cada bairro e as obras necessárias.
                    </div>
                    <div style="border-left: 4px solid #16a34a; background: #f8fafc; padding: 10px 14px; border-radius: 0 8px 8px 0;">
                        <strong>2. Área rural e impostos.</strong> Os 1.670,71 hectares são uma estimativa do estudo cidadão que comparou 2006 com a proposta de 2026. Peço a comparação com o mapa legalmente vigente. O efeito sobre IPTU ou ITR depende da legislação e da situação de cada imóvel. O CTN não estabelece a regra geral de três melhoramentos mencionada no manifesto. Os 20.000 m² correspondem à fração mínima de parcelamento indicada pelo Incra para São Roque.
                    </div>
                    <div style="border-left: 4px solid #ea580c; background: #f8fafc; padding: 10px 14px; border-radius: 0 8px 8px 0;">
                        <strong>3. Quatro loteamentos.</strong> A regra sobre lotes mínimos está no art. 71, § 1º, da LC 40/2006, na redação proposta pelo PLC 4, página 36. Corrijo a indicação do art. 36. Peço que sejam publicados os critérios, a justificativa e o tratamento dado a áreas semelhantes. O índice usado pelo site, sozinho, não demonstra favorecimento.
                    </div>
                    <div style="border-left: 4px solid #dc2626; background: #f8fafc; padding: 10px 14px; border-radius: 0 8px 8px 0;">
                        <strong>4. Áreas de risco.</strong> As 22 áreas aparecem na carta municipal. O arquivo vetorial do Serviço Geológico do Brasil de 2023 examinado contém três setores. Peço que sejam comparados os mapas e indicadas as medidas de proteção para cada trecho. Os 50% de permeabilidade constam como proposta no manifesto. A Lei 12.608/2012 não fixa esse percentual.
                    </div>
                </div>

                <p style="font-size: 12.5px; margin: 0 0 24px 0;">
                    Peço que esta nota acompanhe a leitura do manifesto. Eventual adesão a uma versão revista deve ser registrada separadamente. Solicito ciência do encaminhamento dado a esta manifestação.
                </p>

                <hr style="border: 0; border-top: 2px solid #0f172a; margin: 22px 0;" />

                <h2 style="font-size: 16px; text-transform: uppercase; margin: 0 0 4px 0; font-family: sans-serif; color: #0f172a;">
                    Complemento à manifestação individual
                </h2>
                <p style="font-size: 12.5px; font-family: sans-serif; color: #475569; margin: 0 0 14px 0; font-weight: bold;">
                    PLC 3/2026-E (9181/2026) e PLC 4/2026-E (9182/2026)
                </p>

                <p style="font-size: 13px; margin: 0 0 10px 0;">
                    Apresento os quatro pedidos abaixo em meu próprio nome. Peço sua juntada, juntamente com a manifestação e a nota de esclarecimento, aos dois processos e sua apreciação antes da votação.
                </p>
                <p style="font-size: 12.5px; color: #334155; font-style: italic; margin: 0 0 16px 0;">
                    Os parágrafos reproduzem os pedidos da versão 2 do manifesto "Crescer exige responsabilidade!", publicada em 01/12/2026. As adesões anteriores permanecem vinculadas à versão anterior.
                </p>

                <h3 style="font-size: 13.5px; font-family: sans-serif; color: #1e3a8a; margin: 14px 0 4px 0;">Água e esgoto</h3>
                <p style="font-size: 12.5px; margin: 0 0 12px 0;">
                    Solicitamos a publicação da capacidade disponível de água e esgoto por bairro, da demanda adicional estimada para os novos índices urbanísticos e das obras necessárias de ampliação. Propomos distinguir formalmente em lei a comprovação de viabilidade técnica (antes da aprovação do projeto) da comprovação de ligação e funcionamento efetivo das redes e tratamento (antes da ocupação / habite-se).
                </p>

                <h3 style="font-size: 13.5px; font-family: sans-serif; color: #14532d; margin: 14px 0 4px 0;">Área rural e tributação</h3>
                <p style="font-size: 12.5px; margin: 0 0 12px 0;">
                    Defendemos a manutenção da zona rural e solicitamos: (a) mapa oficial das áreas que efetivamente mudam frente ao zoneamento legalmente vigente; (b) identificação das propriedades rurais produtivas atingidas; e (c) nota técnica explicando os efeitos tributários (ITR/IPTU) e os procedimentos de resguardo para produtores e chacareiros.
                </p>

                <h3 style="font-size: 13.5px; font-family: sans-serif; color: #7c2d12; margin: 14px 0 4px 0;">Quatro loteamentos</h3>
                <p style="font-size: 12.5px; margin: 0 0 12px 0;">
                    Solicitamos quadro comparativo oficial informando, antes da votação: (1) qual seria o lote mínimo pela regra geral; (2) qual passa a valer em cada um dos quatro loteamentos; (3) quem pode ser beneficiado pela diferença; e (4) qual razão pública e tratamento conferido a áreas semelhantes justificam a exceção. Propomos ainda critérios objetivos, publicação prévia dos estudos técnicos (EIV, estudos ambientais e hidrológicos) e audiência pública para alterações de zoneamento.
                </p>

                <h3 style="font-size: 13.5px; font-family: sans-serif; color: #7f1d1d; margin: 14px 0 4px 0;">Enchentes e encostas</h3>
                <p style="font-size: 12.5px; margin: 0 0 16px 0;">
                    Solicitamos que a Prefeitura apresente o comparativo entre a Carta XIII e o mapeamento SGB/CPRM 2023, mostre o setor de Paisagem Colonial/Goianã no mapa, informe qual ocupação já é permitida, delimite a bacia de contribuição das águas pluviais a montante e indique expressamente qual regra protege as famílias em cada trecho — avaliando a adoção local de taxa mínima de permeabilidade de 50% e dispositivos de contenção pluvial mediante justificativa técnica.
                </p>

                <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin-top: 18px; font-family: sans-serif; font-size: 12.5px; color: #1e293b;">
                    <h3 style="font-size: 13.5px; margin: 0 0 6px 0; color: #0f172a;">Participação cidadã na primeira versão do manifesto</h3>
                    <p style="margin: 0 0 8px 0;">
                        Peço que a Câmara registre a participação dos cidadãos que aderiram à primeira versão do manifesto. Eles se manifestaram sobre saneamento, área rural, critérios de zoneamento e proteção das famílias em áreas de risco. O extrato gerado em <strong>01/12/2026 às 22h21</strong> exibia <strong>93 registros</strong>. As adesões dizem respeito ao texto original, que continua disponível para consulta (<a href="manifesto-v1.html" target="_blank" rel="noopener" style="color: #0f172a; font-weight: 700;">cópia pública da versão 1</a>). Os pedidos revisados são apresentados neste protocolo em meu próprio nome.
                    </p>
                    <p style="margin: 0; font-size: 11.5px; color: #475569;">
                        <strong>Proteção de dados (LGPD — Lei nº 13.709/2018, arts. 6º e 12):</strong> A coleta de assinaturas foi encerrada. Nomes, CPFs, códigos individuais e relatos identificáveis não são exibidos nesta cópia pública.
                    </p>
                </div>
            </div>
        `;

        if (!standalone) return innerBody;

        return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Texto Protocolado (01/12/2026) • Plano Diretor de São Roque (PLCs 3 e 4/2026-E)</title>
    <style>
        body { background: #f1f5f9; margin: 24px; font-family: sans-serif; }
        @media print {
            body { background: #fff; margin: 0; padding: 12mm; }
            .public-doc-sheet { padding: 0 !important; }
            a { text-decoration: none !important; color: inherit !important; }
            div { page-break-inside: avoid; }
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
    },

    printPublicDocument: function () {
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
        }, 350);
    },

    bindEvents: function () {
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

        const btnOpenDoc = document.getElementById('btnOpenPublicDoc');
        if (btnOpenDoc) btnOpenDoc.addEventListener('click', () => this.openPublicDocumentModal());

        const btnFooterDoc = document.getElementById('btnFooterPublicDoc');
        if (btnFooterDoc) btnFooterDoc.addEventListener('click', () => this.openPublicDocumentModal());

        // Controles do Modal do Documento Protocolado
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
            btnPrintPublicDoc.addEventListener('click', () => this.printPublicDocument());
        }
    }
};
