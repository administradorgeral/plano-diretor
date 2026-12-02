/* ==========================================================================
   4. DIAGNOSTICS.JS — Modal-Card Unificado de Análise Territorial (Versão 2 • 01/12/2026)
      Alinhado à conferência documental dos PLCs 3 e 4/2026-E, SGB/CPRM, Carta XIII,
      SNIS (2022), ARSESP (2020), CTN art. 32 e Lei Federal nº 12.608/2012.
   ========================================================================== */

window.AppDiagnostics = {
    pointInPolygon: function (point, vs) {
        const x = point[0], y = point[1];
        let inside = false;
        for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
            const xi = vs[i][0], yi = vs[i][1];
            const xj = vs[j][0], yj = vs[j][1];
            const intersect = ((yi > y) !== (yj > y))
                && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    },

    findZoneForCoord: function (lng, lat, featureCollection) {
        if (!featureCollection || !featureCollection.features) return null;
        for (const feat of featureCollection.features) {
            const geom = feat.geometry;
            if (!geom) continue;
            if (geom.type === 'Polygon') {
                if (this.pointInPolygon([lng, lat], geom.coordinates[0])) return feat.properties;
            } else if (geom.type === 'MultiPolygon') {
                for (const poly of geom.coordinates) {
                    if (this.pointInPolygon([lng, lat], poly[0])) return feat.properties;
                }
            }
        }
        return null;
    },

    // Abre diretamente o Modal-Card ao clicar em qualquer polígono de Zona no mapa
    openZoneModal: function (props, tagLabel, layer, clickLatLng) {
        let center = clickLatLng;
        if (!center) {
            if (layer && typeof layer.getBounds === 'function') {
                center = layer.getBounds().getCenter();
            } else {
                center = AppState.map.getCenter();
            }
        }
        AppState.lastSelectedZone = { props: props, center: center, timeLabel: tagLabel };

        const zoneName = props.nome_zona || 'Zona Urbanística';
        const areaStr = props.area_ha ? `${Math.round(props.area_ha).toLocaleString('pt-BR')} hectares` : 'Área Municipal';

        this.showStreetImpactModal(zoneName, areaStr, center.lat, center.lng, props, null, tagLabel);
    },

    // Abre diretamente o Modal-Card ao clicar em qualquer Pino Crítico (C1..C4) ou Pino de Risco (!)
    openPointModal: function (props, categoryLabel, lat, lng) {
        const dossierDetails = {
            'CASO_01': {
                lei: 'PLC 4/2026-E (Anexo I), LC 65/2012 (art. 2º e art. 29) & LC 66/2012 (ZUCAer)',
                negativo: 'O gabarito de 100 m para Ocupação Estratégica e Desenvolvimento Econômico lindeiros à Rodovia Castello Branco já constava na LC 65/2012. Antes de votar os PLCs 3 e 4/2026-E, é essencial delimitar quais imóveis já tinham essa regra e quais passariam a tê-la na revisão, além de comprovar a capacidade real de abastecimento de água e esgotamento sanitário para a demanda projetada.'
            },
            'CASO_02': {
                lei: 'PLC 4/2026-E, Art. 71, § 1º (pág. 36, alterando a LC 40/2006) & Lei Estadual 11.579/2003',
                negativo: 'O art. 71, § 1º (p. 36 do PLC 4/2026-E) remete o tamanho mínimo dos lotes de quatro loteamentos ("Planalto Verde", "Parque Taxaquara", "Chácaras Primavera" e "Patrimônio do Carmo") ao contrato padrão ou ao registro imobiliário. O dispositivo e o índice do site, sozinhos, não comprovam favorecimento nem que os quatro loteamentos estejam integralmente na APA, mas justificam pedir quadro comparativo entre a regra geral e a específica, quem se beneficia da diferença e qual razão pública a fundamenta.'
            },
            'CASO_03': {
                lei: 'Estudo Cidadão (2006 vs. 2026), Consolidação Municipal (p. 89), CTN art. 32, STJ Tema 174 / Súmula 626 & INCRA (FMP 20.000 m²)',
                negativo: 'A comparação cidadã entre o mapa de 2006 e a proposta de 2026 aponta redução estimada de 1.670,71 ha na zona rural (-12,7%). Para saber quanto a votação altera de fato, é preciso comparar a proposta com o zoneamento legalmente vigente (incluindo leis posteriores a 2006), mapear propriedades produtivas atingidas e esclarecer os efeitos tributários caso a caso — pois a incidência de IPTU ou ITR depende do CTN (art. 32, §§ 1º e 2º) e da comprovação de exploração rural (STJ Tema 174 e Súmula 626). Em São Roque, 20.000 m² correspondem à Fração Mínima de Parcelamento registrada pelo INCRA.'
            },
            'CASO_04': {
                lei: 'PLC 3/2026-E (pág. 11), SNIS (2022) & Relatório ARSESP (2020)',
                negativo: 'Os dados históricos oficiais mostram defasagem no saneamento: no SNIS 2022, 39.581 de 79.484 pessoas (49,8%) contavam com coleta de esgoto; no relatório da ARSESP (2020), a cobertura com coleta era de 71,5% frente à meta contratual de 90%. O PLC 3/2026-E (p. 11) já exige atestado de existência das redes e diretrizes da concessionária para Estudo de Impacto de Vizinhança, mas a existência de tubulação na rua não informa quanta demanda adicional a rede suporta. Pedimos dados de capacidade por bairro e obras necessárias.'
            }
        };

        const extraInfo = dossierDetails[props.id] || {
            lei: 'Carta XIII Municipal / IPT (22 áreas) & Levantamento SGB/CPRM (2023 — 3 setores vetoriais)',
            negativo: props.resumo || 'Área que exige verificação cartográfica e medidas expressas de proteção antes da votação dos PLCs 3 e 4/2026-E.'
        };

        const leadBoxHtml = `
            <div class="negative-impact-lead">
                <div class="negative-impact-lead-header">
                    <span class="negative-impact-lead-title">
                        <i data-lucide="alert-octagon" style="width: 17px; height: 17px; color: #ef4444;"></i>
                        ${props.id ? props.id.replace('_', ' ') : 'ALERTA'} • ${(props.categoria || categoryLabel).toUpperCase()}
                    </span>
                    <span class="citizen-badge critico">IMPACTO DIRETO</span>
                </div>
                <div class="negative-impact-lead-body">
                    <strong>O que está em jogo na votação:</strong> ${extraInfo.negativo}
                </div>
                <div style="font-size: 11px; color: #fca5a5; background: rgba(0,0,0,0.35); padding: 6px 10px; border-radius: 6px;">
                    <strong>Base Documental:</strong> ${extraInfo.lei}
                </div>
            </div>
        `;

        this.showStreetImpactModal(props.titulo, props.categoria || categoryLabel, lat, lng, null, leadBoxHtml, categoryLabel);
    },

    showSpotZoningCard: function (props, layer) {
        let center = null;
        if (layer && typeof layer.getBounds === 'function') {
            center = layer.getBounds().getCenter();
        } else {
            center = AppState.map.getCenter();
        }
        const areaStr = props.area_ha ? `${Math.round(props.area_ha).toLocaleString('pt-BR')} ha` : '';
        this.showStreetImpactModal(props.nome_zona || 'Área Selecionada', areaStr, center.lat, center.lng, props, null, null);
    },

    // Construtor Unificado do Modal-Card com Foco no Impacto Negativo Real
    showStreetImpactModal: function (name, bairro, lat, lng, customProps, customLeadBoxHtml, customTag) {
        const bundle = AppState.bundle;
        const streetModal = document.getElementById('streetModal');

        AppState.currentInspectedNeighborhood = bairro && !bairro.includes('hectares') ? `${name} (${bairro})` : name;

        const z06Props = this.findZoneForCoord(lng, lat, bundle.zoneamento_2006);
        let z26Props = customProps || this.findZoneForCoord(lng, lat, bundle.zoneamento_2026);

        let szProps = (customProps && customProps.score_spot_zoning !== undefined)
            ? customProps
            : this.findZoneForCoord(lng, lat, bundle.spot_zoning);

        if (!szProps && z26Props && bundle.spot_zoning && bundle.spot_zoning.features) {
            const matchFeat = bundle.spot_zoning.features.find(f => f.properties.nome_zona === z26Props.nome_zona);
            if (matchFeat) szProps = matchFeat.properties;
        }

        const z06Name = z06Props ? z06Props.nome_zona : 'Rural / Baixa Densidade (2006)';
        const z26Name = z26Props ? z26Props.nome_zona : (customProps ? customProps.nome_zona : 'Zona em Revisão (2026)');

        const n26 = z26Name.toLowerCase();
        const n06 = z06Name.toLowerCase();
        const locName = (name + ' ' + bairro + ' ' + z26Name).toLowerCase();

        const isSpotZoning = szProps && (szProps.score_spot_zoning >= 35 || szProps.is_spot_zoning);
        const spotScore = szProps ? szProps.score_spot_zoning : 0;
        const spotNivel = szProps ? (szProps.nivel_spot_zoning || 'Moderado') : 'Moderado';
        const spotDiag = szProps ? szProps.diagnostico : 'Zoneamento padrão compatível com o tecido urbano ou rural do entorno.';
        const spotIlha = Math.round((szProps ? szProps.i_ilha || 0 : 0) * 100);
        const spotDelta = szProps ? szProps.delta_gab_m || 0 : 0;
        const spotDeltaTo = szProps ? szProps.delta_to_pct || 0 : 0;

        const spec06 = AppConfig.ZONE_SPECS[z06Name] || { gabarito: 'Até 9m (2 andares)', to: '20% a 40%', ca: '0.4 a 1.0' };
        const spec26 = AppConfig.ZONE_SPECS[z26Name] || { gabarito: 'Até 18m a 21m', to: '50% a 70%', ca: '1.2 a 2.4' };
        const areaHa = (customProps && customProps.area_ha) || (z26Props && z26Props.area_ha) || (z06Props && z06Props.area_ha);

        // Preenche o modal-title-wrap unificado: Tag de Auditoria + Comparativo Temporal
        let headerTag = '';
        let headerColor = '#38bdf8';

        if (customTag && (customTag.includes('DOSSIÊ') || customTag.includes('ALERTA'))) {
            headerTag = customTag.toUpperCase();
            headerColor = '#ef4444';
        } else if (isSpotZoning) {
            headerTag = `CONTRASTE URBANÍSTICO (ISZ) • ${spotNivel.toUpperCase()} (${spotScore}/100) • REQUER JUSTIFICATIVA`;
            headerColor = '#f87171';
        } else {
            headerTag = `ANÁLISE TERRITORIAL • PADRÃO REGULAR (ISZ: ${spotScore}/100)`;
            headerColor = '#38bdf8';
        }

        const tagEl = document.getElementById('modalStreetTag');
        if (tagEl) {
            tagEl.textContent = headerTag;
            tagEl.style.color = headerColor;
        }

        document.getElementById('modalStreetTitle').textContent = bairro && !bairro.includes('hectares') ? `${name} • ${bairro}` : name;
        document.getElementById('modalStreetMeta').innerHTML = `
            <span>Referência (2006): <strong style="color:#cbd5e1;">${z06Name}</strong></span>
            <span style="color:#64748b;">→</span>
            <span>Proposta (2026): <strong style="color:#38bdf8;">${z26Name}</strong></span>
            ${areaHa ? `<span style="color:#64748b;">•</span> <span>${Math.round(areaHa).toLocaleString('pt-BR')} ha</span>` : ''}
        `;

        // Síntese da Zona no Topo do Modal
        let leadImpactHtml = customLeadBoxHtml || '';
        if (!leadImpactHtml) {
            let leadSummary = 'A proposta altera parâmetros urbanísticos frente ao mapa-base de 2006. Pedimos dados de capacidade de infraestrutura e comparativo com o zoneamento legalmente vigente.';
            if (n26.includes('rural') || n06.includes('rural')) {
                leadSummary = '<strong>Área Rural em Análise (2006 vs. 2026):</strong> É necessário comparar a proposta com o zoneamento legalmente vigente, identificar propriedades produtivas atingidas e esclarecer eventuais efeitos sobre ITR e IPTU caso a caso.';
            } else if (n26.includes('turístic') || n26.includes('turistico')) {
                leadSummary = '<strong>Zona de Interesse Turístico:</strong> Prevê gabarito de até 18 metros em áreas com fragmentos de vegetação e nascentes; pedimos comprovação prévia de capacidade de água, esgoto e drenagem.';
            } else if (n26.includes('média') || n26.includes('media')) {
                leadSummary = '<strong>Zona de Média Densidade:</strong> Permite gabarito de até 21 metros (7 andares) e taxa de ocupação de até 70%; pedimos demonstração de capacidade das redes de água, esgoto e drenagem por bairro.';
            } else if (n26.includes('estratégica') || n26.includes('zucaer') || n26.includes('desenvolvimento econômico')) {
                leadSummary = '<strong>Zona Estratégica:</strong> Prevê parâmetros elevados (como gabarito até 30 m ou 100 m, regra que em trechos da Castello Branco já constava na LC 65/2012). Pedimos delimitar o que muda na revisão e os estudos de suporte.';
            } else if (n26.includes('manancial') || n26.includes('zupa')) {
                leadSummary = '<strong>Proteção de Mananciais:</strong> Bacia relevante para o abastecimento municipal; pedimos transparência sobre os critérios aplicados a loteamentos (art. 71, § 1º do PLC 4/2026-E) e capacidade de saneamento.';
            }

            leadImpactHtml = `
                <div class="clean-lead-card">
                    <div class="clean-lead-header">
                        <span class="clean-lead-title">
                            <i data-lucide="compass" style="width: 15px; height: 15px; color: #38bdf8;"></i>
                            Diagnóstico territorial (Versão 2 • 01/12/2026)
                        </span>
                    </div>
                    <div class="clean-lead-text">${leadSummary}</div>
                    <div class="clean-metrics-grid">
                        <div class="clean-metric-item">
                            <span>Altura Máxima (2026)</span>
                            <strong>${spec26.gabarito}</strong>
                        </div>
                        <div class="clean-metric-item">
                            <span>Taxa de Ocupação (2026)</span>
                            <strong>Até ${spec26.to}</strong>
                        </div>
                        <div class="clean-metric-item">
                            <span>Referência (2006)</span>
                            <strong>${spec06.gabarito}</strong>
                        </div>
                    </div>
                </div>
            `;
        }

        // Indicador de Contraste Urbanístico (ISZ) — com ressalva metodológica explícita
        let spotZoningBox = '';
        if (isSpotZoning) {
            spotZoningBox = `
            <div class="clean-spot-callout critico">
                <div class="clean-spot-title">
                    <i data-lucide="alert-triangle" style="width: 14px; height: 14px; color: #ef4444;"></i>
                    <span>Indicador de Contraste com o Entorno (ISZ) • ${spotNivel} (${spotScore}/100)</span>
                </div>
                <div class="clean-spot-body">
                    <strong>Leitura técnica:</strong> ${spotDiag} <em>Nota metodológica: este índice mede contraste geométrico e de parâmetros frente ao entorno; sozinho, não demonstra favorecimento, mas aponta áreas que merecem justificativa pública antes do voto.</em>
                    <div class="clean-spot-badges">
                        <span class="spot-pill">Ilhamento: <strong>${spotIlha}% dissimilar</strong></span>
                        <span class="spot-pill">Salto de Gabarito: <strong>+${spotDelta}m sobre vizinhos</strong></span>
                        <span class="spot-pill">Ocupação do Solo: <strong>+${spotDeltaTo}% de ocupação</strong></span>
                    </div>
                </div>
            </div>`;
        } else {
            spotZoningBox = `
            <div class="clean-spot-callout regular">
                <div class="clean-spot-title">
                    <i data-lucide="shield-check" style="width: 14px; height: 14px; color: #10b981;"></i>
                    <span>Indicador de Contraste com o Entorno (ISZ): Padrão Regular (${spotScore}/100)</span>
                </div>
                <div class="clean-spot-body">
                    <strong>Leitura técnica:</strong> Os parâmetros desta zona mantêm continuidade morfológica com as áreas vizinhas no modelo comparativo (2006 vs. 2026).
                </div>
            </div>`;
        }

        // Textos revisados e juridicamente precisos (Versão 2 • 01/12/2026)
        const isRuralTransition = n06.includes('rural') && !n26.includes('rural');
        const d1Text = isRuralTransition
            ? 'A eventual mudança entre ITR e IPTU depende da legislação (CTN, art. 32, §§ 1º e 2º) e da situação de cada imóvel — a exploração rural comprovada pode manter a incidência de ITR mesmo em zona urbana (STJ, Tema 174 e Súmula 626). Pedimos esclarecimento oficial dos efeitos tributários e das áreas produtivas atingidas.'
            : 'Alterações de potencial construtivo podem influenciar a valorização imobiliária e a base tributária; pedimos transparência sobre os impactos locais antes da votação.';

        const isSaneamentoCritico = n26.includes('manancial') || locName.includes('carmo') || locName.includes('canguera') || locName.includes('vinho');
        const d2Text = isSaneamentoCritico
            ? 'Área sensível de manancial que exige dados oficiais sobre capacidade de abastecimento e esgotamento por bairro. Embora o PLC 3 (p. 11) preveja atestado de existência de redes para EIV, a existência de rede não informa a capacidade real de atendimento.'
            : 'Dados históricos oficiais indicam defasagem no saneamento (SNIS 2022: 49,8% da população com coleta; ARSESP 2020: 71,5% ante meta de 90%). Pedimos capacidade de água e esgoto por bairro, demanda adicional e distinção entre viabilidade (antes da aprovação) e ligação/funcionamento (antes da ocupação).';

        const d3Text = `A proposta indica gabarito de até ${spec26.gabarito} e taxa de ocupação de até ${spec26.to}. Pedimos publicação clara dos critérios técnicos e comparativo com o zoneamento legalmente vigente.`;

        const isViaryBottleneck = locName.includes('mailasqui') || locName.includes('raposo');
        const d4Text = isViaryBottleneck
            ? 'Corredor com fluxo intenso na Rodovia Raposo Tavares; pedimos estudos de capacidade viária, drenagem pluvial e delimitação das áreas de contribuição para prevenção de alagamentos e deslizamentos.'
            : 'Pedimos sobreposição oficial das áreas de risco (Carta XIII municipal / 22 áreas e setores SGB/CPRM 2023, incluindo Paisagem Colonial/Goianã), delimitação das áreas de contribuição pluvial e indicação das medidas de proteção por trecho.';

        const html = `
            ${leadImpactHtml}
            ${spotZoningBox}

            <div class="clean-impact-grid">
                <div class="clean-impact-item">
                    <div class="clean-impact-header">
                        <i data-lucide="badge-dollar-sign" style="color:#f59e0b;width:15px;height:15px;"></i>
                        <span>1. Área Rural &amp; Tributação (ITR/IPTU)</span>
                    </div>
                    <div class="clean-impact-body">${d1Text}</div>
                </div>

                <div class="clean-impact-item">
                    <div class="clean-impact-header">
                        <i data-lucide="droplet" style="color:#38bdf8;width:15px;height:15px;"></i>
                        <span>2. Água &amp; Esgoto (Capacidade Real)</span>
                    </div>
                    <div class="clean-impact-body">${d2Text}</div>
                </div>

                <div class="clean-impact-item">
                    <div class="clean-impact-header">
                        <i data-lucide="building" style="color:#60a5fa;width:15px;height:15px;"></i>
                        <span>3. Parâmetros &amp; Critérios Públicos</span>
                    </div>
                    <div class="clean-impact-body">${d3Text}</div>
                </div>

                <div class="clean-impact-item">
                    <div class="clean-impact-header">
                        <i data-lucide="car" style="color:#a78bfa;width:15px;height:15px;"></i>
                        <span>4. Drenagem, Riscos &amp; Mobilidade</span>
                    </div>
                    <div class="clean-impact-body">${d4Text}</div>
                </div>
            </div>

            <div class="clean-notice-strip">
                ⚖️ <strong>Revisão Documental (Versão 2 • 01/12/2026):</strong> As informações desta tela foram atualizadas após conferência das fontes oficiais (PLCs 3 e 4/2026-E, SNIS 2022, ARSESP 2020, Carta XIII e SGB 2023).
            </div>
        `;

        document.getElementById('modalStreetBody').innerHTML = html;
        streetModal.classList.add('visible');
        lucide.createIcons();
    }
};
