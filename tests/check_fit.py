import fitdecode, sys, glob, collections
for f in sorted(glob.glob(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../tests/out/*.fit')):
    cnt = collections.Counter(); first = None; sess = None; laps = []
    with fitdecode.FitReader(f, check_crc=fitdecode.CrcCheck.RAISE) as fr:
        for fr_ in fr:
            if isinstance(fr_, fitdecode.FitDataMessage):
                cnt[fr_.name] += 1
                if fr_.name == 'record' and first is None and cnt['record'] == 30: first = {fl.name: fl.value for fl in fr_.fields}
                if fr_.name == 'session': sess = {fl.name: fl.value for fl in fr_.fields if fl.value is not None}
                if fr_.name == 'lap': laps.append(round(fr_.get_value('total_timer_time')))
    print(f.split('/')[-1], 'CRC ok', dict(cnt))
    print('  record30:', first)
    print('  session:', {k: sess[k] for k in ['sport','sub_sport','total_timer_time','total_distance','avg_power','max_power','normalized_power','avg_heart_rate','total_ascent','threshold_power','start_time'] if k in sess})
    print('  laps s:', laps)
