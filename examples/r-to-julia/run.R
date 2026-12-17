# 新しいRセッションで source("run.R") と入力します。
source("connect.R")
juliaCall("include", normalizePath("rt.jl"))

df <- read.csv("rt_data.csv", stringsAsFactors = FALSE)
df$correct <- as.logical(df$correct)
stopifnot(!anyNA(df), is.numeric(df$rt), all(is.finite(df$rt)),
          all(df$cond %in% c("cong", "incong")))
ids <- sort(unique(df$id))

compare_rt <- function(rows, ids) {
  # Rで1人1行にします。誤答を除いた後も、全員の両条件が必要です。
  m <- with(rows, tapply(rt, list(id, cond), mean))
  stopifnot(identical(rownames(m), ids),
            all(c("cong", "incong") %in% colnames(m)), !anyNA(m))
  cong <- unname(m[, "cong"])
  incong <- unname(m[, "incong"])

  # Juliaで参加者ごとの差をまとめて計算し、Rの引き算と照合します。
  gaps <- juliaCall("rt_gaps", cong, incong)
  stopifnot(isTRUE(all.equal(gaps, incong - cong)))
  names(gaps) <- ids
  c(n = nrow(rows), gaps, paired = mean(gaps))
}

results <- rbind(correct = compare_rt(df[df$correct, ], ids),
                 all = compare_rt(df, ids))
print(round(results, 2))
