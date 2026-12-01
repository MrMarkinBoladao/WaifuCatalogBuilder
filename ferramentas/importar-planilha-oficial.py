#!/usr/bin/env python3
"""Importa a planilha oficial de personagens do Waifu Catalog (Main Listing) para dados/banco/oficial.json.

Uso:  python3 ferramentas/importar-planilha-oficial.py CAMINHO/Waifu_Catalog_Main_Listing.xlsx
Precisa de openpyxl (pip install openpyxl).

A planilha é baixada em File > Download > Microsoft Excel (.xlsx), ou pelo link publicado com
?output=xlsx. Abas de cálculo (Budgets, CaptureSale Prices, World Ratings) e Rides são ignoradas.
Saída no mesmo formato compacto do banco do Interactive:
  {fonte, geradoEm, obras: [...], personagens: [[nome, obraIdx, sub, tier, ''], ...]}
tier é um número de 1 a 10 ou 'X', 'Y', 'Z'.
"""
import datetime, json, os, sys

import openpyxl

IGNORAR = {'Budgets', 'CaptureSale Prices', 'World Ratings', 'Rides'}
COL_NOME = ('Name', 'Monster')
COL_TIER = ('Tier', 'Rating')
COL_OBRA = ('Home Setting', 'Home Franchise', 'Source', 'Series', 'Category')
COL_SUB = ('Subcategory', 'Subgroup', 'Debut', 'Type', 'Region')
SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados', 'banco', 'oficial.json')
SAIDA_MUNDOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados', 'banco', 'mundos.json')


def ler_mundos(ws):
    """World Ratings: grupos de três colunas (Rating, World, Condition) lado a lado."""
    linhas = list(ws.iter_rows(values_only=True))
    mundos, vistos = [], set()
    for linha in linhas[1:]:
        for k in range(0, len(linha) - 1, 3):
            dr, mundo = linha[k], texto(linha[k + 1])
            cond = texto(linha[k + 2]) if k + 2 < len(linha) else ''
            if not mundo or not isinstance(dr, (int, float)):
                continue
            chave = (mundo.lower(), cond.lower())
            if chave in vistos:
                continue
            vistos.add(chave)
            mundos.append([mundo, cond, int(dr)])
    mundos.sort(key=lambda m: (m[0].lower(), m[2], m[1].lower()))
    return mundos


def texto(v):
    return ' '.join(str(v).split()) if v is not None else ''


def tier(v):
    if isinstance(v, (int, float)) and float(v).is_integer() and 1 <= v <= 10:
        return int(v)
    s = texto(v).upper()
    return s if s in ('X', 'Y', 'Z') else None


def coluna(cab, nomes):
    for n in nomes:
        if n in cab:
            return cab.index(n)
    return None


def ler_aba(ws):
    linhas = list(ws.iter_rows(values_only=True))
    # O cabeçalho é a primeira linha que tem uma coluna de nome e uma de tier (Waifu Perks tem um aviso antes).
    for h, linha in enumerate(linhas[:5]):
        cab = [texto(c) for c in linha]
        ni, ti = coluna(cab, COL_NOME), coluna(cab, COL_TIER)
        if ni is not None and ti is not None:
            break
    else:
        return [], 0
    oi, si = coluna(cab, COL_OBRA), coluna(cab, COL_SUB)
    perk = coluna(cab, ('Perk Name',))
    base = coluna(cab, ('Base Character',))
    saida, pulados = [], 0
    for linha in linhas[h + 1:]:
        celula = lambda i: linha[i] if i is not None and i < len(linha) else None
        nome = texto(celula(ni))
        if not nome:
            continue
        t = tier(celula(ti))
        if t is None:
            pulados += 1
            continue
        obra = texto(celula(oi)) or ws.title.replace('DLC ', '')
        sub = texto(celula(si))
        if perk is not None:
            sub = 'Waifu Perk: ' + texto(celula(perk)) + (' (' + texto(celula(base)) + ')' if texto(celula(base)) else '')
        saida.append((nome, obra, sub, t, ws.title))
    return saida, pulados


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
    obras, idx, personagens, vistos = [], {}, [], set()
    for ws in wb.worksheets:
        if ws.title in IGNORAR:
            continue
        lista, pulados = ler_aba(ws)
        print(f'{ws.title}: {len(lista)} personagens' + (f', {pulados} sem tier válido' if pulados else ''))
        for nome, obra, sub, t, aba in lista:
            chave = (nome.lower(), obra.lower(), sub.lower())
            if chave in vistos:
                continue
            vistos.add(chave)
            if obra not in idx:
                idx[obra] = len(obras)
                obras.append(obra)
            personagens.append([nome, idx[obra], sub, t, ''])
    saida = {
        'fonte': 'Waifu Catalog - Main Listing (planilha oficial)',
        'geradoEm': datetime.date.today().isoformat(),
        'obras': obras,
        'personagens': personagens,
    }
    if 'World Ratings' in wb.sheetnames:
        mundos = ler_mundos(wb['World Ratings'])
        with open(SAIDA_MUNDOS, 'w', encoding='utf-8') as f:
            json.dump({'fonte': saida['fonte'], 'geradoEm': saida['geradoEm'], 'mundos': mundos}, f, ensure_ascii=False, separators=(',', ':'))
        print(f'{len(mundos)} mundos com DR em {os.path.normpath(SAIDA_MUNDOS)}')
    destino = sys.argv[2] if len(sys.argv) > 2 else SAIDA
    with open(destino, 'w', encoding='utf-8') as f:
        json.dump(saida, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(personagens)} personagens de {len(obras)} obras em {os.path.normpath(destino)}')


if __name__ == '__main__':
    main()
