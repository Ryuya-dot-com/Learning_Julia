# 2列は同じ参加者の順に並べて渡します。単位はミリ秒です。
function rt_gaps(cong, incong)
    length(cong) == length(incong) || error("参加者の数が一致しません")
    return incong .- cong
end

# include の戻り値として関数そのものをRに渡さないようにします。
nothing
