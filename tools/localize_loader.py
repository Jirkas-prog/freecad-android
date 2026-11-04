"""Display-only patches for the pinned upstream loader; capability checks stay intact."""

def localize(page):
    replacements = [
        ('<head>', '<head><script src="android-i18n.js"></script>', 1),
        ("__bootStatus.textContent='Error'", "__bootStatus.textContent=ffTr('Error')", 1),
        ("__bootStatus.textContent=(m[1]||'Downloading').replace(/[…\\.\\s]+$/,'')||'Downloading'",
         "__bootStatus.textContent=ffTr((m[1]||'Downloading').replace(/[…\\.\\s]+$/,'')||'Downloading')", 1),
        ("__bootDetail.textContent=m[2]+'% of ~115 MB'", "__bootDetail.textContent=m[2]+'%'", 1),
        ("__bootStatus.textContent=paren[1].replace(/[…\\.\\s]+$/,'')||paren[1]",
         "__bootStatus.textContent=ffTr(paren[1].replace(/[…\\.\\s]+$/,'')||paren[1])", 1),
        ("__bootDetail.textContent=paren[2]", "__bootDetail.textContent=ffBootDetail(paren[2])", 1),
        ("__bootStatus.textContent=String(msg).replace(/…$/,'')", "__bootStatus.textContent=ffTr(String(msg).replace(/…$/,''))", 1),
        ("st.textContent='FreeCAD loaded'", "st.textContent=ffTr('FreeCAD loaded')", 1),
        ("var mobile = why === 'mobile';", "queueMicrotask(() => window.ffCompatibility(why));\n    var mobile = why === 'mobile';", 1),
        ("esc(title||'Select Color')", "esc(title||ffTr('Select Color'))", 1),
        ("\n      ov.appendChild(box); document.body.appendChild(ov);",
         "\n      box.querySelector('[data-a=cancel]').textContent=ffTr('Cancel');\n      ov.appendChild(box); document.body.appendChild(ov);", 2),
    ]
    for before,after,count in replacements:
        assert page.count(before)==count, 'Pinned loader localization changed: '+before
        page=page.replace(before,after)
    return page
