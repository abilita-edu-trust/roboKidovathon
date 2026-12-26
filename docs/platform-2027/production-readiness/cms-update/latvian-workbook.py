# The Latvian review workbook: latvian-review.csv (from latvian-sheet.ts) as one bilingual workbook for a native reviewer,
# with the English source next to each Latvian text, drop-down decisions and yellow cells to fill in.
#
#   python3 latvian-workbook.py <latvian-review.csv> <actions.json> <latvian-review.xlsx>
#
# Needs openpyxl (pip install openpyxl). Sheets: Read me, New Latvian (mandatory), No Latvian (mandatory),
# Existing (optional). Rows whose Latvian is the editors' own text with only a date or the Blix clause edited are marked.
import csv, json, re, sys
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment

src, actions_path, out = sys.argv[1:4]
rows = list(csv.DictReader(open(src, encoding='utf-8')))
actions = json.load(open(actions_path, encoding='utf-8'))
edited = {}
for step in actions['sites']['riga']:
    for s in step.get('set', []):
        if s['path'].endswith('.lv'):
            edited[(step['edit'], s['path'][:-3])] = ("Only the Blix clause was removed from the editors' text" if step['edit'] == 'footer' else "Only the date was changed in the editors' text")

SECTION = {
    'header': 'Menu', 'hero': 'Top banner', 'riga-2027': 'Riga 2027', 'season-2026': '2026 season in Sweden',
    'opportunities': 'Opportunities', 'partners': 'Partner logos', 'experience': 'Programmes, venues and registration',
    'meet-us': 'Meet us', 'journey': 'Find your path (audience journeys)', 'winners': 'Winners', 'teams': 'Teams and final day',
    'vote': 'Ideas and vote', 'volunteer': 'Volunteer', 'footer': 'Footer', 'jury': 'Jury', 'speakers': 'Speakers',
}
F = 'Arial'
base = Font(name=F, size=10)
bold = Font(name=F, size=10, bold=True)
head = Font(name=F, size=10, bold=True, color='FFFFFF')
title = Font(name=F, size=14, bold=True)
headfill = PatternFill('solid', fgColor='1F3A5F')
fill_in = PatternFill('solid', fgColor='FFF2CC')
thin = Side(style='thin', color='BFBFBF')
box = Border(left=thin, right=thin, top=thin, bottom=thin)
wrap = Alignment(wrap_text=True, vertical='top')

wb = Workbook()
readme = wb.active
readme.title = 'Read me'


def table(ws, headers, widths, data, fill_cols, decision_values):
    ws.append(headers)
    for c, w in enumerate(widths, 1):
        ws.column_dimensions[ws.cell(1, c).column_letter].width = w
        cell = ws.cell(1, c)
        cell.font, cell.fill, cell.alignment, cell.border = head, headfill, Alignment(wrap_text=True, vertical='center'), box
    for r in data:
        ws.append(r)
    for row in ws.iter_rows(min_row=2, max_row=ws.max_row):
        for cell in row:
            cell.font, cell.alignment, cell.border = base, wrap, box
            if cell.column in fill_cols:
                cell.fill = fill_in
    ws.freeze_panes = 'A2'
    ws.auto_filter.ref = ws.dimensions
    dv = DataValidation(type='list', formula1='"' + ','.join(decision_values) + '"', allow_blank=True)
    ws.add_data_validation(dv)
    col = ws.cell(1, min(fill_cols)).column_letter
    dv.add(f'{col}2:{col}{max(ws.max_row, 2)}')
    ws.row_dimensions[1].height = 30


def where(r):
    return 'Site CMS, Riga' if r['Where it is edited'].startswith('Site CMS') else 'Website translation file (developer)'


new = [r for r in rows if r['Latvian status'].startswith('NEW')]
missing = [r for r in rows if r['Latvian status'] == 'MISSING']
existing = [r for r in rows if r['Latvian status'] == 'existing']

H = ['#', 'Where on the Riga site', 'Field', 'English (source)', 'Latvian (draft, as it will show)',
     'Decision', 'Corrected Latvian (only if Decision is Change)', 'Comment', 'Where it is changed', 'Note']
W = [5, 24, 26, 48, 48, 12, 48, 28, 20, 26]

ws = wb.create_sheet('New Latvian')
table(ws, H, W, [[i + 1, SECTION.get(r['Section'], r['Section']), r['Field'], r['English'], r['Latvian on the site'], '', '', '', where(r),
                  edited.get((r['Section'], r['Field']), '')]
                 for i, r in enumerate(new)], {6, 7, 8}, ['OK', 'Change'])

ws = wb.create_sheet('No Latvian')
HM = ['#', 'Where on the Riga site', 'Field', 'English (shown in Latvian mode now)', 'Decision', 'Latvian to add (only if Decision is Add Latvian)', 'Comment', 'Where it is changed']
table(ws, HM, [5, 24, 26, 40, 16, 44, 28, 20],
      [[i + 1, SECTION.get(r['Section'], r['Section']), r['Field'], r['English'], '', '', '', where(r)] for i, r in enumerate(missing)],
      {5, 6, 7}, ['Keep English', 'Add Latvian'])

ws = wb.create_sheet('Existing (optional)')
table(ws, H[:9], W[:9], [[i + 1, SECTION.get(r['Section'], r['Section']), r['Field'], r['English'], r['Latvian on the site'], '', '', '', where(r)]
                         for i, r in enumerate(existing)], {6, 7, 8}, ['OK', 'Change'])

# Read me
readme.column_dimensions['A'].width = 34
readme.column_dimensions['B'].width = 20
readme.column_dimensions['C'].width = 20
readme.column_dimensions['D'].width = 60
lines = [
    ('Riga Future Innovators 2027: Latvian review', title),
    ('For a native Latvian reviewer. English is the source; the Latvian is what riga.iniac.se will show after the release.', base),
    ('', base),
    ('What to do', bold),
    ('1. Sheet "New Latvian" (required): every text whose Latvian is new in this release. Choose OK or Change in Decision; if Change, write the corrected Latvian.', base),
    ('2. Sheet "No Latvian" (required): texts that show in English in Latvian mode. Choose Keep English (names, measurements) or Add Latvian and write it.', base),
    ('3. Sheet "Existing (optional)": Latvian already on the site, written by the Riga editors. Review only if time allows.', base),
    ('Only the yellow cells are for you. Please don\'t change the other columns: they identify where each text goes.', base),
    ('Names stay as they are: RoboKidovation, Future InnoHack, Kid InnoHack, Young InnoHack, INIAC, SkillSkolan, ISR.', base),
    ('', base),
    ('Example (not part of the review)', bold),
]
for text, font in lines:
    readme.append([text])
    readme.cell(readme.max_row, 1).font = font
    readme.cell(readme.max_row, 1).alignment = Alignment(wrap_text=False, vertical='top')
ex_h = ['English (source)', 'Decision', 'Corrected Latvian', 'Comment']
readme.append(ex_h)
for c in range(1, 5):
    readme.cell(readme.max_row, c).font, readme.cell(readme.max_row, c).fill, readme.cell(readme.max_row, c).border = head, headfill, box
readme.append(['School workshops', 'Change', 'Darbnīcas skolās', 'Example only: a more natural word order.'])
for c in range(1, 5):
    cell = readme.cell(readme.max_row, c)
    cell.font, cell.border, cell.alignment = base, box, wrap
    if c > 1:
        cell.fill = fill_in
readme.append([''])
readme.append(['Progress', '', '', ''])
readme.cell(readme.max_row, 1).font = bold
readme.append(['Sheet', 'Texts', 'Decided', ''])
for c in range(1, 4):
    readme.cell(readme.max_row, c).font, readme.cell(readme.max_row, c).fill, readme.cell(readme.max_row, c).border = head, headfill, box
for name, col in (('New Latvian', 'F'), ('No Latvian', 'E'), ('Existing (optional)', 'F')):
    n = len(new) if name == 'New Latvian' else len(missing) if name == 'No Latvian' else len(existing)
    readme.append([name, f"=COUNTA('{name}'!A2:A{n + 1})", f"=COUNTA('{name}'!{col}2:{col}{n + 1})", ''])
    for c in range(1, 4):
        readme.cell(readme.max_row, c).font, readme.cell(readme.max_row, c).border = base, box
readme.append([''])
readme.append(['Made from the Site CMS update rerun on the production content of 26 December 2026 (Riga saved version 10).'])
readme.cell(readme.max_row, 1).font = Font(name=F, size=9, italic=True)
readme.cell(5, 1).comment = Comment('Decision has a drop-down: OK or Change.', 'Release team')
wb.calculation.fullCalcOnLoad = True
wb.save(out)
print(len(new), len(missing), len(existing))
