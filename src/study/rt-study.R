# rt_data.csv があるフォルダで実行します。反応時間はミリ秒です。
df <- read.csv("rt_data.csv", stringsAsFactors = FALSE)
df$correct <- as.logical(df$correct)
stopifnot(!anyNA(df$correct))
ids <- sort(unique(df$id))

compare_times <- function(rows, label, ids) {
  # 参加者ごとに2条件を横に並べ、同じ人の中で引きます。
  m <- with(rows, tapply(rt, list(id, cond), mean))
  stopifnot(identical(rownames(m), ids), !anyNA(m))
  gaps <- m[, "incong"] - m[, "cong"]

  # すべての試行を条件ごとにまとめた場合とも比べます。
  pooled <- mean(rows$rt[rows$cond == "incong"]) -
            mean(rows$rt[rows$cond == "cong"])
  cat(sprintf("%s  n=%d\n", label, nrow(rows)))
  for (id in ids) {
    cat(sprintf("%s  %.2f\n", id, gaps[id]))
  }
  cat(sprintf("paired=%.2f  pooled=%.2f\n", mean(gaps), pooled))
}

compare_times(df[df$correct, ], "correct", ids)
compare_times(df, "all", ids)
